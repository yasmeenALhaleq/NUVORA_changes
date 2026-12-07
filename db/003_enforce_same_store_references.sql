-- Enforce same-store references for orders and order items.
-- This migration is intentionally separate from 002 and must be reviewed/applied
-- explicitly against the target Neon branch.

BEGIN;

-- Refuse to proceed if existing rows already contain cross-store references.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.orders o
    JOIN public.customers c ON c.id = o.customer_id
    WHERE c.store_id <> o.store_id
  ) THEN
    RAISE EXCEPTION 'Cannot add same-store customer constraint: cross-store orders exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    JOIN public.products p ON p.id = oi.product_id
    WHERE p.store_id <> o.store_id
  ) THEN
    RAISE EXCEPTION 'Cannot add same-store product constraint: cross-store order items exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.order_items oi
    LEFT JOIN public.orders o ON o.id = oi.order_id
    WHERE o.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Cannot add order-item store scope: orphan order items exist';
  END IF;
END;
$$;

-- PostgreSQL requires a unique key matching the referenced composite columns.
-- id is already a primary key; these constraints make (id, store_id) referenceable.
ALTER TABLE public.orders
  ADD CONSTRAINT orders_id_store_id_key UNIQUE (id, store_id);

ALTER TABLE public.products
  ADD CONSTRAINT products_id_store_id_key UNIQUE (id, store_id);

ALTER TABLE public.customers
  ADD CONSTRAINT customers_id_store_id_key UNIQUE (id, store_id);

-- Store scope is derived from the parent order, not supplied by the browser.
ALTER TABLE public.order_items
  ADD COLUMN store_id uuid;

UPDATE public.order_items oi
SET store_id = o.store_id
FROM public.orders o
WHERE o.id = oi.order_id;

ALTER TABLE public.order_items
  ALTER COLUMN store_id SET NOT NULL;

CREATE OR REPLACE FUNCTION public.set_order_item_store_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $function$
BEGIN
  SELECT o.store_id
    INTO NEW.store_id
  FROM public.orders o
  WHERE o.id = NEW.order_id;

  -- If the order is not visible/found, NOT NULL / FK checks reject the row.
  RETURN NEW;
END;
$function$;

CREATE TRIGGER order_items_set_store_id
BEFORE INSERT OR UPDATE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.set_order_item_store_id();

-- Replace single-column foreign keys with same-store composite foreign keys.
ALTER TABLE public.orders
  DROP CONSTRAINT orders_customer_id_fkey;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_customer_same_store_fkey
  FOREIGN KEY (customer_id, store_id)
  REFERENCES public.customers (id, store_id)
  ON DELETE SET NULL (customer_id);

ALTER TABLE public.order_items
  DROP CONSTRAINT order_items_order_id_fkey,
  DROP CONSTRAINT order_items_product_id_fkey;

ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_order_same_store_fkey
  FOREIGN KEY (order_id, store_id)
  REFERENCES public.orders (id, store_id)
  ON DELETE CASCADE;

ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_product_same_store_fkey
  FOREIGN KEY (product_id, store_id)
  REFERENCES public.products (id, store_id)
  ON DELETE SET NULL (product_id);

COMMIT;
