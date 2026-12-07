DROP POLICY IF EXISTS "Allow public read access to tmdb_cache" ON public.tmdb_cache;
REVOKE ALL ON public.tmdb_cache FROM anon, authenticated;
GRANT ALL ON public.tmdb_cache TO service_role;