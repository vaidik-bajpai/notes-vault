-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table to store user roles (admin vs viewer)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Folders table for hierarchical organization
create table if not exists public.folders (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  parent_id uuid references public.folders(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Notes table
create table if not exists public.notes (
  id uuid default uuid_generate_v4() primary key,
  folder_id uuid references public.folders(id) on delete cascade,
  title text not null,
  content text default '' not null,
  original_slide_url text, -- Cloudflare R2 URL or key
  original_file_name text,
  file_size bigint,
  extraction_status text default 'pending' check (extraction_status in ('pending', 'processing', 'completed', 'failed', 'none')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on all tables
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.notes enable row level security;

-- Function to check if the current user is an admin
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- Trigger to automatically create a profile entry when a user signs up
create or replace function public.handle_new_user()
returns trigger as $$
declare
  user_count int;
begin
  select count(*) into user_count from public.profiles;
  -- The very first registered user becomes 'admin', subsequent users become 'viewer' by default
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case when user_count = 0 then 'admin' else 'viewer' end
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Profiles policies
create policy "Allow authenticated users to read profiles"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Allow admins to update profiles"
  on public.profiles for update
  to authenticated
  using (public.is_admin());

-- Folders policies
create policy "Allow all authenticated users to read folders"
  on public.folders for select
  to authenticated
  using (true);

create policy "Allow admins to insert folders"
  on public.folders for insert
  to authenticated
  with check (public.is_admin());

create policy "Allow admins to update folders"
  on public.folders for update
  to authenticated
  using (public.is_admin());

create policy "Allow admins to delete folders"
  on public.folders for delete
  to authenticated
  using (public.is_admin());

-- Notes policies
create policy "Allow all authenticated users to read notes"
  on public.notes for select
  to authenticated
  using (true);

create policy "Allow admins to insert notes"
  on public.notes for insert
  to authenticated
  with check (public.is_admin());

create policy "Allow admins to update notes"
  on public.notes for update
  to authenticated
  using (public.is_admin());

create policy "Allow admins to delete notes"
  on public.notes for delete
  to authenticated
  using (public.is_admin());
