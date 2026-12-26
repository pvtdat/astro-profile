-- Move the visible Hero identity and current focus into the CMS record.
alter table public.portfolio_hero
  add column name text not null default 'Dat Pham'
    check (char_length(trim(name)) between 1 and 100),
  add column job_title text not null default 'Software & AI Engineer'
    check (char_length(trim(job_title)) between 1 and 120),
  add column current_focus_title text not null default 'AI RnD & Product Engineering'
    check (char_length(trim(current_focus_title)) between 1 and 160),
  add column current_focus_description text not null default 'Mình vừa nghiên cứu, huấn luyện mô hình AI, vừa trực tiếp lập trình phần mềm để đưa mô hình vào vận hành thực tế thay vì chỉ dừng lại ở bước thử nghiệm.'
    check (char_length(trim(current_focus_description)) between 1 and 1000);
