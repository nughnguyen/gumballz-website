-- Giao acc game thu cong (manual fulfillment) — chay 1 lan tren Supabase that.
-- Cach chay: Supabase Dashboard -> SQL Editor -> dan toan bo file -> Run.
-- 1) Trigger reserve_deliver_offer_account: don co metadata.fulfillment='manual'
--    thi bo qua tru kho tu dong (don van tao duoc khi kho het acc).
-- 2) RPC buy_game_account_offer_with_wallet: them tham so p_fulfillment
--    (mac dinh 'auto', tuong thich nguoc — code cu goi 4 tham so van chay).
BEGIN;
CREATE OR REPLACE FUNCTION public.reserve_deliver_offer_account()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  offer_uuid uuid;
  offer_row public.game_account_offers%ROWTYPE;
  account_row public.game_account_inventory%ROWTYPE;
  pack_row public.game_account_packs%ROWTYPE;
  requested_pack text;
  requested_id text;
  requested_quantity integer;
  processed integer := 0;
  reserved_ids jsonb := '[]'::jsonb;
  deliveries jsonb := '[]'::jsonb;
BEGIN
  IF NEW.metadata->>'type' IS DISTINCT FROM 'game_account_offer_purchase'
     OR NEW.status NOT IN ('pending','success')
     OR (TG_OP='UPDATE' AND OLD.status='success') THEN RETURN NEW; END IF;
  -- Don giao thu cong: khong tru kho tu dong, admin nhap TK/MK de giao sau.
  IF NEW.metadata->>'fulfillment' = 'manual' THEN RETURN NEW; END IF;
  IF (NEW.metadata->>'offer_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RAISE EXCEPTION 'invalid_game_account_offer'; END IF;
  offer_uuid := (NEW.metadata->>'offer_id')::uuid;
  SELECT * INTO offer_row FROM public.game_account_offers WHERE id=offer_uuid AND is_active FOR UPDATE;
  IF offer_row.id IS NULL THEN RAISE EXCEPTION 'game_account_offer_unavailable'; END IF;
  requested_quantity := CASE WHEN offer_row.offer_type='community' THEN coalesce((NEW.metadata->>'quantity')::integer,1) ELSE 1 END;
  IF requested_quantity<1 OR requested_quantity>50 THEN RAISE EXCEPTION 'invalid_game_account_quantity'; END IF;

  IF offer_row.offer_type='community' THEN
    IF TG_OP='UPDATE' AND jsonb_typeof(NEW.metadata->'reserved_game_account_ids')='array' THEN
      FOR requested_id IN SELECT jsonb_array_elements_text(NEW.metadata->'reserved_game_account_ids') LOOP
        SELECT * INTO account_row FROM public.game_account_inventory WHERE id=requested_id::uuid AND offer_id=offer_uuid AND status='reserved' AND transaction_id=NEW.id FOR UPDATE;
        IF account_row.id IS NULL THEN RAISE EXCEPTION 'game_account_reservation_lost'; END IF;
        UPDATE public.game_account_inventory SET status='sold',sold_to=NEW.user_id,reserved_at=NULL,sold_at=now() WHERE id=account_row.id RETURNING * INTO account_row;
        deliveries:=deliveries||jsonb_build_array(jsonb_build_object('username',account_row.username,'password',account_row.password));
        processed:=processed+1;
      END LOOP;
      IF processed<>requested_quantity THEN RAISE EXCEPTION 'game_account_reservation_lost'; END IF;
    ELSE
      FOR account_row IN SELECT * FROM public.game_account_inventory WHERE offer_id=offer_uuid AND status='available' ORDER BY random() LIMIT requested_quantity FOR UPDATE SKIP LOCKED LOOP
        UPDATE public.game_account_inventory SET status=CASE WHEN NEW.status='success' THEN 'sold' ELSE 'reserved' END,transaction_id=NEW.id,sold_to=CASE WHEN NEW.status='success' THEN NEW.user_id ELSE NULL END,reserved_at=CASE WHEN NEW.status='pending' THEN now() ELSE NULL END,sold_at=CASE WHEN NEW.status='success' THEN now() ELSE NULL END WHERE id=account_row.id RETURNING * INTO account_row;
        reserved_ids:=reserved_ids||jsonb_build_array(account_row.id);
        IF NEW.status='success' THEN deliveries:=deliveries||jsonb_build_array(jsonb_build_object('username',account_row.username,'password',account_row.password)); END IF;
        processed:=processed+1;
      END LOOP;
      IF processed<>requested_quantity THEN RAISE EXCEPTION 'game_account_inventory_out_of_stock'; END IF;
      NEW.metadata:=NEW.metadata||jsonb_build_object('reserved_game_account_ids',reserved_ids,'quantity',requested_quantity);
    END IF;
    IF NEW.status='success' THEN NEW.metadata:=NEW.metadata||jsonb_build_object('game_account_deliveries',deliveries,'offer_title',offer_row.title,'offer_type','community'); END IF;
    RETURN NEW;
  END IF;

  IF offer_row.offer_type='mystery' THEN
    requested_pack:=NEW.metadata->>'pack_id';
    IF requested_pack ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      SELECT * INTO pack_row FROM public.game_account_packs WHERE id=requested_pack::uuid AND offer_id=offer_uuid AND status=CASE WHEN NEW.status='success' AND TG_OP='UPDATE' THEN 'reserved' ELSE 'available' END AND (transaction_id IS NULL OR transaction_id=NEW.id) FOR UPDATE;
    ELSE
      SELECT * INTO pack_row FROM public.game_account_packs WHERE offer_id=offer_uuid AND status='available' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
    END IF;
    IF pack_row.id IS NULL THEN RAISE EXCEPTION 'game_account_pack_out_of_stock'; END IF;
  ELSIF NEW.metadata ? 'pack_id' THEN RAISE EXCEPTION 'individual_offer_has_no_pack_code';
  END IF;

  IF NEW.metadata->>'reserved_game_account_id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT * INTO account_row FROM public.game_account_inventory WHERE id=(NEW.metadata->>'reserved_game_account_id')::uuid AND offer_id=offer_uuid AND status='reserved' AND transaction_id=NEW.id FOR UPDATE;
  END IF;
  IF account_row.id IS NULL THEN
    SELECT * INTO account_row FROM public.game_account_inventory WHERE offer_id=offer_uuid AND status='available' ORDER BY random() LIMIT 1 FOR UPDATE SKIP LOCKED;
    IF account_row.id IS NULL THEN RAISE EXCEPTION 'game_account_inventory_out_of_stock'; END IF;
    UPDATE public.game_account_inventory SET status=CASE WHEN NEW.status='success' THEN 'sold' ELSE 'reserved' END,transaction_id=NEW.id,sold_to=CASE WHEN NEW.status='success' THEN NEW.user_id ELSE NULL END,reserved_at=CASE WHEN NEW.status='pending' THEN now() ELSE NULL END,sold_at=CASE WHEN NEW.status='success' THEN now() ELSE NULL END WHERE id=account_row.id RETURNING * INTO account_row;
  ELSIF NEW.status='success' THEN
    UPDATE public.game_account_inventory SET status='sold',sold_to=NEW.user_id,reserved_at=NULL,sold_at=now() WHERE id=account_row.id RETURNING * INTO account_row;
  END IF;
  IF pack_row.id IS NOT NULL THEN
    UPDATE public.game_account_packs SET status=CASE WHEN NEW.status='success' THEN 'sold' ELSE 'reserved' END,transaction_id=NEW.id,sold_at=CASE WHEN NEW.status='success' THEN now() ELSE NULL END WHERE id=pack_row.id RETURNING * INTO pack_row;
    NEW.metadata:=NEW.metadata||jsonb_build_object('pack_id',pack_row.id,'pack_code',pack_row.code);
  END IF;
  NEW.metadata:=NEW.metadata||jsonb_build_object('reserved_game_account_id',account_row.id,'offer_title',offer_row.title,'offer_type',offer_row.offer_type);
  IF NEW.status='success' THEN NEW.metadata:=NEW.metadata||jsonb_build_object('game_account_delivery',jsonb_build_object('username',account_row.username,'password',account_row.password,'delivered_at',now())); END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS transactions_reserve_offer_account ON public.transactions;
CREATE TRIGGER transactions_reserve_offer_account BEFORE INSERT OR UPDATE OF status,metadata ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.reserve_deliver_offer_account();
DROP FUNCTION IF EXISTS public.buy_game_account_offer_with_wallet(text,uuid,uuid);
CREATE OR REPLACE FUNCTION public.buy_game_account_offer_with_wallet(p_user_id text,p_offer_id uuid,p_pack_id uuid DEFAULT NULL,p_quantity integer DEFAULT 1,p_fulfillment text DEFAULT 'auto')
RETURNS TABLE(purchase_transaction_id uuid,remaining_balance bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE offer_row public.game_account_offers%ROWTYPE; balance_now bigint; new_transaction_id uuid; metadata_json jsonb; order_code text; total_amount bigint;
BEGIN
  SELECT * INTO offer_row FROM public.game_account_offers WHERE id=p_offer_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'game_account_offer_unavailable'; END IF;
  IF p_quantity<1 OR p_quantity>50 OR (offer_row.offer_type<>'community' AND p_quantity<>1) THEN RAISE EXCEPTION 'invalid_game_account_quantity'; END IF;
  total_amount:=offer_row.price_vnd*p_quantity;
  IF total_amount>100000000 THEN RAISE EXCEPTION 'game_account_amount_too_large'; END IF;
  INSERT INTO public.wallet_accounts(user_id,balance) VALUES(p_user_id,0) ON CONFLICT(user_id) DO NOTHING;
  SELECT balance INTO balance_now FROM public.wallet_accounts WHERE user_id=p_user_id FOR UPDATE;
  IF balance_now<total_amount THEN RAISE EXCEPTION 'wallet_balance_insufficient'; END IF;
  IF offer_row.offer_type='mystery' THEN metadata_json:=jsonb_build_object('type','game_account_offer_purchase','offer_id',p_offer_id,'pack_id',p_pack_id,'offer_title',offer_row.title,'offer_type','mystery','fulfillment',p_fulfillment);
  ELSIF offer_row.offer_type='community' THEN metadata_json:=jsonb_build_object('type','game_account_offer_purchase','offer_id',p_offer_id,'quantity',p_quantity,'offer_title',offer_row.title,'offer_type','community','fulfillment',p_fulfillment);
  ELSE metadata_json:=jsonb_build_object('type','game_account_offer_purchase','offer_id',p_offer_id,'offer_title',offer_row.title,'offer_type','individual','fulfillment',p_fulfillment); END IF;
  order_code:='GZ'||upper(substr(replace(pg_catalog.gen_random_uuid()::text,'-',''),1,10));
  INSERT INTO public.transactions(user_id,amount,description,status,method,rewarded,metadata) VALUES(p_user_id,total_amount,order_code,'success','Wallet',true,metadata_json) RETURNING id INTO new_transaction_id;
  IF total_amount>0 THEN
    INSERT INTO public.wallet_ledger(user_id,transaction_id,entry_type,amount,description) VALUES(p_user_id,new_transaction_id,'purchase',total_amount,offer_row.title||CASE WHEN p_quantity>1 THEN ' ? '||p_quantity ELSE '' END);
    UPDATE public.wallet_accounts SET balance=balance-total_amount,updated_at=now() WHERE user_id=p_user_id;
  END IF;
  RETURN QUERY SELECT new_transaction_id,balance_now-total_amount;
END;
$$;
REVOKE ALL ON FUNCTION public.buy_game_account_offer_with_wallet(text,uuid,uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.buy_game_account_offer_with_wallet(text,uuid,uuid,integer,text) TO service_role;
COMMIT;
