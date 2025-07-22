-- Check if the trigger exists
SELECT tgname, tgrelid::regclass, tgfoid::regproc
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- Check if the function exists
SELECT proname, pronamespace::regnamespace, prosrc
FROM pg_proc
WHERE proname = 'handle_new_user';
