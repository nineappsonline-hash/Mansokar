-- FIRST5: 5% off a customer's first non-demo order.
-- Eligibility is checked in BOTH checkout_quote and place_order.
-- `place_order` holds the coupon row lock while checking and recording redemption.
DO $mopc$
DECLARE
  target regprocedure;
  fn text;
  marker text := 'if not found then raise exception ''Invalid or expired coupon'';end if;';
  eligibility text := $block$
if upper(p_coupon)='FIRST5' and exists(
  select 1 from public.orders previous_order
  where previous_order.demo=false and (
    (p_user is not null and previous_order.user_id=p_user)
    or previous_order.customer->>'phone'=p_customer->>'phone'
  )
) then
  raise exception 'Invalid or expired coupon';
end if;
$block$;
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'public.checkout_quote(jsonb,jsonb,text,text,uuid,boolean)'::regprocedure,
    'public.place_order(uuid,jsonb,jsonb,text,text,text,uuid,boolean)'::regprocedure
  ] LOOP
    fn := pg_get_functiondef(target);
    IF position('MOPC_FIRST_ORDER_COUPON_GUARD' IN fn)>0 THEN
      CONTINUE;
    END IF;
    IF position(marker IN fn)=0 THEN
      RAISE EXCEPTION 'FIRST5 enforcement marker missing in %',target;
    END IF;
    fn := replace(fn,marker,marker || E'\n' ||
      '-- MOPC_FIRST_ORDER_COUPON_GUARD' || E'\n' || eligibility);
    EXECUTE fn;
  END LOOP;
END $mopc$;

insert into public.coupons
 (code,kind,amount,starts_at,ends_at,max_redemptions,redemptions,per_customer_limit,scope_category)
values
 ('FIRST5','percentage',5,now() - interval '1 minute','2030-12-31 23:59:59+00',1000000,0,1,null)
on conflict(code) do update
set kind='percentage',amount=5,
    starts_at=least(public.coupons.starts_at,now() - interval '1 minute'),
    ends_at='2030-12-31 23:59:59+00',
    max_redemptions=greatest(public.coupons.max_redemptions,1000000),
    per_customer_limit=1,scope_category=null;
