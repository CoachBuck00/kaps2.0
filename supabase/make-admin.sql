-- Run after creating your own user. Change the email first.
insert into public.profiles (id, role) select id, 'admin' from auth.users where email = 'you@example.com'
on conflict (id) do update set role = 'admin';
