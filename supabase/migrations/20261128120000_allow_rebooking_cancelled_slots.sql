begin;

set local lock_timeout = '5s';
set local statement_timeout = '30s';

do $$
declare
  v_reservas_oid oid := 'public.reservas'::regclass;
  v_index_oid oid := to_regclass('public.reservas_unique_active_slot_idx');
  v_constraint_oid oid;
  v_constraint_index_oid oid;
  v_index_ok boolean;
  v_active_index_predicate text;
  v_key_columns text[];
  v_status_check_ok boolean;
begin
  lock table public.reservas in access exclusive mode;

  select constraint_info.oid, constraint_info.conindid
  into v_constraint_oid, v_constraint_index_oid
  from pg_constraint constraint_info
  where constraint_info.conrelid = v_reservas_oid
    and constraint_info.conname = 'reservas_barbero_id_fecha_hora_key'
    and constraint_info.contype = 'u'
    and constraint_info.convalidated
    and pg_get_constraintdef(constraint_info.oid) = 'UNIQUE (barbero_id, fecha, hora)';

  if v_constraint_oid is null then
    raise exception 'No existe la restriccion UNIQUE auditada con su definicion exacta.';
  end if;

  select constraint_info.convalidated
    and pg_get_constraintdef(constraint_info.oid) =
      'CHECK ((estado = ANY (ARRAY[''confirmada''::text, ''cancelada''::text, ''cita_fijada''::text, ''bloqueado''::text])))'
  into v_status_check_ok
  from pg_constraint constraint_info
  where constraint_info.conrelid = v_reservas_oid
    and constraint_info.conname = 'reservas_estado_check'
    and constraint_info.contype = 'c';

  if coalesce(v_status_check_ok, false) is not true
    or exists (
      select 1 from pg_attribute attribute
      where attribute.attrelid = v_reservas_oid
        and attribute.attname in ('barbero_id', 'fecha', 'hora', 'estado')
        and (attribute.attisdropped or not attribute.attnotnull)
    )
  then
    raise exception 'Las columnas o el CHECK de estados no garantizan valores de agenda validos y no nulos.';
  end if;

  select index_info.indisunique
     and index_info.indisvalid
     and index_info.indisready
     and index_info.indislive
     and index_info.indpred is not null
     and index_info.indexprs is null
     and index_info.indnkeyatts = 3
     and index_info.indnatts = 3,
         pg_get_expr(index_info.indpred, index_info.indrelid),
         array(
           select attribute.attname::text
           from unnest(index_info.indkey) with ordinality key_column(attnum, position)
           join pg_attribute attribute
             on attribute.attrelid = index_info.indrelid
            and attribute.attnum = key_column.attnum
           order by key_column.position
         )
  into v_index_ok, v_active_index_predicate, v_key_columns
  from pg_index index_info
  join pg_class index_class on index_class.oid = index_info.indexrelid
  join pg_namespace index_schema on index_schema.oid = index_class.relnamespace
  where index_info.indexrelid = v_index_oid
    and index_info.indrelid = v_reservas_oid
    and index_schema.nspname = 'public'
    and index_class.relname = 'reservas_unique_active_slot_idx'
    and index_class.relkind = 'i'
    and exists (
      select 1 from pg_am access_method
      where access_method.oid = index_class.relam
        and access_method.amname = 'btree'
    );

  if coalesce(v_index_ok, false) is not true
    or v_key_columns is distinct from array['barbero_id', 'fecha', 'hora']::text[]
    or v_active_index_predicate is distinct from '(estado <> ''cancelada''::text)'
  then
    raise exception 'El indice unico parcial no coincide exactamente con la proteccion de horarios activos esperada.';
  end if;

  if exists (
    select 1
    from pg_constraint constraint_info
    where constraint_info.contype = 'f'
      and constraint_info.conindid = v_constraint_index_oid
  ) then
    raise exception 'La restriccion UNIQUE tiene una dependencia de clave foranea.';
  end if;

  if v_constraint_oid is not null then
    alter table public.reservas
      drop constraint reservas_barbero_id_fecha_hora_key;
  end if;

  if not exists (
    select 1
    from pg_index index_info
    where index_info.indexrelid = v_index_oid
      and index_info.indrelid = v_reservas_oid
      and index_info.indisunique
      and index_info.indisvalid
      and index_info.indisready
      and index_info.indislive
  ) then
    raise exception 'El indice unico parcial dejo de estar operativo.';
  end if;
end;
$$;

commit;
