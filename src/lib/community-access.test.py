"""Live access regression; run after creating a temporary auth test user.

Provide COMMUNITY_TEST_POST and COMMUNITY_TEST_COMMENT for test-owned rows.
The caller is responsible for deleting those fixtures after the test.
"""
import asyncio
import os
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def check_community_access():
    post_id = os.environ["COMMUNITY_TEST_POST"]
    comment_id = os.environ["COMMUNITY_TEST_COMMENT"]
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        await page.goto("http://localhost:8080/topluluk", wait_until="networkidle")
        await page.evaluate("""async ({postId, commentId}) => {
          const {supabase: s} = await import('/src/integrations/supabase/client.ts');
          const {data: {user}, error: authError} = await s.auth.getUser();
          if (authError || !user) throw Error('A signed-in test user is required');
          const profile = await s.from('profiles').select('id').eq('id', user.id).single();
          if (profile.error || !profile.data) throw Error('Registered membership is required');
          const posts = await s.from('community_posts').select('id,user_id');
          if (posts.error || !posts.data?.some(p => p.id === postId))
            throw Error('A registered member must read their test post');
          if (!posts.data.some(p => p.user_id !== user.id))
            throw Error('Member sharing must still allow posts by other members');
          const comments = await s.from('community_comments').select('id,post_id').eq('id', commentId);
          if (comments.error || comments.data?.length !== 1 || comments.data[0].post_id !== postId)
            throw Error('Members must read comments on visible posts');
          for (const table of ['community_posts', 'community_comments']) {
            const response = await fetch(s.supabaseUrl + '/rest/v1/' + table + '?select=id', {
              headers: {apikey: s.supabaseKey}
            });
            const result = await response.json();
            if (response.ok && (!Array.isArray(result) || result.length > 0))
              throw Error('Anonymous visitors must not read community data');
          }
        }""", {"postId": post_id, "commentId": comment_id})
        await page.get_by_text("Access regression test", exact=True).wait_for()
        await page.screenshot(path="/tmp/browser/community-access/member-feed.png")
        await browser.close()
    print("PASS: registered post sharing, parent-scoped comments, anonymous denial")


if __name__ == "__main__":
    asyncio.run(check_community_access())