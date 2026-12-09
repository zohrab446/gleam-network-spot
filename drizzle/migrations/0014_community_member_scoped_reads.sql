ALTER POLICY community_read ON public.community_posts TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.profiles AS member
    WHERE member.id = (SELECT auth.uid())
  )
);
ALTER POLICY comments_read ON public.community_comments TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.community_posts AS post
    WHERE post.id = community_comments.post_id
  )
);
COMMENT ON POLICY community_read ON public.community_posts IS 'Registered members can read the shared community feed; accounts without a profile cannot read posts.';
COMMENT ON POLICY comments_read ON public.community_comments IS 'Comments inherit visibility from their parent post through its row-level access policy.';