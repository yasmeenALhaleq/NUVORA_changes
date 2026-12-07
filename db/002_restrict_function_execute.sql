-- Restrict helper/RPC execution to signed-in users.
-- Both functions remain SECURITY INVOKER; this removes unnecessary anonymous/PUBLIC access.

REVOKE EXECUTE ON FUNCTION public.uid() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.uid() FROM anonymous;
GRANT EXECUTE ON FUNCTION public.uid() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.seed_demo_data() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.seed_demo_data() FROM anonymous;
GRANT EXECUTE ON FUNCTION public.seed_demo_data() TO authenticated;
