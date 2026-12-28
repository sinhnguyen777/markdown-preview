-- Chạy file này trong Supabase Dashboard > SQL Editor
create table if not exists folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  parent_id uuid references folders(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  folder_id uuid references folders(id) on delete set null,
  title text not null default 'Untitled.md',
  content text not null default '',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table folders enable row level security;
alter table documents enable row level security;

create policy "folders: owner all" on folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "documents: owner all" on documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Ai có link cũng xem được document đã bật Share
create policy "documents: public read" on documents
  for select using (is_public);

-- Quyền truy cập cho API (project mới của Supabase không tự cấp)
grant select, insert, update, delete on folders, documents to authenticated;
grant select on documents to anon;
