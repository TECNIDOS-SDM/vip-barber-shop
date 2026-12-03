begin;

set local lock_timeout = '5s';
set local statement_timeout = '30s';

create table public.configuracion_promocion_publica (
  id smallint primary key check (id = 1),
  miercoles_2x1_activa boolean not null default true
);

alter table public.configuracion_promocion_publica enable row level security;
revoke all on table public.configuracion_promocion_publica
  from public, anon, authenticated, service_role;
grant select, update on table public.configuracion_promocion_publica to service_role;

insert into public.configuracion_promocion_publica (id, miercoles_2x1_activa)
values (1, false);

commit;
