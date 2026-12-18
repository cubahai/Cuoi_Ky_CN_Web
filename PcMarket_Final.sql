--
-- PostgreSQL database dump
--

\restrict 6HHE3BXy2W1NzPxu2lAauNltPi0yu0exDpv0XMy1mXeQYgiX09MwAJudq3npS5W

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-17 23:05:16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 2 (class 3079 OID 16391)
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- TOC entry 5184 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- TOC entry 286 (class 1255 OID 16607)
-- Name: cancel_my_order(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cancel_my_order(p_customer text, p_order text) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
  UPDATE orders SET status='cancelled' WHERE id=p_order AND customer_id=p_customer
    AND status='pending' AND payment_status='unpaid'
    AND EXISTS (SELECT FROM customers WHERE id=p_customer AND status='active');
  RETURN FOUND;
END $$;


--
-- TOC entry 266 (class 1255 OID 16641)
-- Name: cart_items_touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cart_items_touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at := statement_timestamp();

    RETURN NEW;
END;
$$;


--
-- TOC entry 271 (class 1255 OID 16601)
-- Name: check_inventory_copy(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_inventory_copy() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NOT EXISTS (SELECT FROM products p WHERE p.id=NEW.product_id AND p.id=NEW.sku
    AND p.stock=NEW.current_stock AND p.name=NEW.name AND p.category=NEW.category) THEN
    RAISE EXCEPTION 'Cập nhật thông tin sản phẩm tại products. Nhập kho qua restock_product.';
  END IF;
  RETURN NEW;
END $$;


--
-- TOC entry 269 (class 1255 OID 16597)
-- Name: normalize_stock(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.normalize_stock() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.status <> 'draft' THEN
    NEW.status := CASE WHEN NEW.stock=0 THEN 'out_of_stock' ELSE 'active' END;
  END IF;
  RETURN NEW;
END $$;


--
-- TOC entry 285 (class 1255 OID 16605)
-- Name: order_transition(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.order_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE line record;
BEGIN
  IF NEW.status=OLD.status THEN RETURN NEW; END IF;
  IF NOT ((OLD.status='pending' AND NEW.status IN ('processing','cancelled'))
      OR (OLD.status='processing' AND NEW.status IN ('shipping','cancelled'))
      OR (OLD.status='shipping' AND NEW.status='completed')) THEN
    RAISE EXCEPTION 'Không thể chuyển từ % sang %',OLD.status,NEW.status;
  END IF;
  IF NEW.status='cancelled' THEN
    IF OLD.payment_status='paid' THEN RAISE EXCEPTION 'Không thể hủy đơn đã thu tiền'; END IF;
    FOR line IN SELECT sku,qty FROM order_items WHERE order_id=OLD.id ORDER BY sku LOOP
      UPDATE products SET stock=stock+line.qty WHERE id=line.sku;
    END LOOP;
  ELSIF NEW.status='completed' THEN
    NEW.payment_status:='paid';
    UPDATE customers SET total_spent=total_spent+OLD.total WHERE id=OLD.customer_id;
  END IF;
  RETURN NEW;
END $$;


--
-- TOC entry 284 (class 1255 OID 16604)
-- Name: place_order(text, text, text, text, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.place_order(p_customer text, p_name text, p_phone text, p_address text, p_items jsonb, p_notes text DEFAULT NULL::text) RETURNS text
    LANGUAGE plpgsql
    AS $$
DECLARE oid text; contact text; line record; prod products%ROWTYPE; amount numeric(15,2):=0;
BEGIN
  IF nullif(btrim(p_name),'') IS NULL OR nullif(btrim(p_phone),'') IS NULL
     OR nullif(btrim(p_address),'') IS NULL THEN RAISE EXCEPTION 'Thiếu thông tin người nhận'; END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR p_items='[]'::jsonb THEN
    RAISE EXCEPTION 'Giỏ hàng không hợp lệ';
  END IF;
  SELECT c.email INTO contact FROM customers c JOIN users u ON u.customer_id=c.id
    WHERE c.id=p_customer AND c.status='active' AND u.role='user' FOR UPDATE OF c;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tài khoản không khả dụng'; END IF;
  INSERT INTO orders(customer_id,customer_name,customer_phone,shipping_address,customer_email,notes)
    VALUES(p_customer,btrim(p_name),btrim(p_phone),btrim(p_address),contact,p_notes) RETURNING id INTO oid;
  FOR line IN SELECT * FROM jsonb_to_recordset(p_items) AS x(sku text,qty integer) ORDER BY sku LOOP
    IF line.qty IS NULL OR line.qty<=0 THEN RAISE EXCEPTION 'Số lượng không hợp lệ'; END IF;
    UPDATE products SET stock=stock-line.qty
      WHERE id=line.sku AND stock>=line.qty AND status='active' RETURNING * INTO prod;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sản phẩm % không khả dụng hoặc thiếu hàng',line.sku; END IF;
    INSERT INTO order_items(order_id,sku,name,price,qty) VALUES(oid,prod.id,prod.name,prod.price,line.qty);
    amount:=amount+prod.price*line.qty;
  END LOOP;
  UPDATE orders SET total=amount WHERE id=oid;
  UPDATE customers SET orders_count=orders_count+1,last_order=localtimestamp WHERE id=p_customer;
  RETURN oid;
END $$;


--
-- TOC entry 272 (class 1255 OID 16603)
-- Name: restock_product(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.restock_product(p_id text, p_qty integer) RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE new_stock integer;
BEGIN
  IF p_qty IS NULL OR p_qty<=0 THEN RAISE EXCEPTION 'Số lượng nhập phải dương'; END IF;
  UPDATE products SET stock=stock+p_qty WHERE id=p_id RETURNING stock INTO new_stock;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy sản phẩm %',p_id; END IF;
  UPDATE inventory SET last_restocked=localtimestamp WHERE sku=p_id;
  RETURN new_stock;
END $$;


--
-- TOC entry 270 (class 1255 OID 16599)
-- Name: sync_inventory(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sync_inventory() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO inventory(sku,product_id,name,category,current_stock)
  VALUES(NEW.id,NEW.id,NEW.name,NEW.category,NEW.stock)
  ON CONFLICT (sku) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category,
    current_stock=EXCLUDED.current_stock;
  RETURN NEW;
END $$;


SET default_table_access_method = heap;

--
-- TOC entry 230 (class 1259 OID 16614)
-- Name: cart_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cart_items (
    id integer NOT NULL,
    customer_id character varying(50) NOT NULL,
    product_id character varying(50) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT cart_items_quantity_check CHECK ((quantity > 0))
);


--
-- TOC entry 229 (class 1259 OID 16613)
-- Name: cart_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cart_items ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cart_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 220 (class 1259 OID 16429)
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id character varying(50) DEFAULT (public.gen_random_uuid())::text NOT NULL,
    name character varying(150) NOT NULL,
    email character varying(150) NOT NULL,
    phone character varying(20) NOT NULL,
    tier character varying(20) DEFAULT 'Standard'::character varying NOT NULL,
    total_spent numeric(15,2) DEFAULT 0 NOT NULL,
    orders_count integer DEFAULT 0 NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    join_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_order timestamp without time zone,
    address text,
    CONSTRAINT customers_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'blocked'::character varying])::text[]))),
    CONSTRAINT customers_tier_check CHECK (((tier)::text = ANY ((ARRAY['Diamond'::character varying, 'Gold'::character varying, 'Silver'::character varying, 'Standard'::character varying])::text[])))
);


--
-- TOC entry 224 (class 1259 OID 16508)
-- Name: inventory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory (
    sku character varying(50) NOT NULL,
    product_id character varying(50) NOT NULL,
    name character varying(255) NOT NULL,
    category character varying(50) NOT NULL,
    location character varying(100),
    current_stock integer DEFAULT 0 NOT NULL,
    min_stock integer DEFAULT 5 NOT NULL,
    max_stock integer DEFAULT 100 NOT NULL,
    unit_cost numeric(15,2) DEFAULT 0 NOT NULL,
    supplier character varying(150),
    last_restocked timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT inventory_check CHECK (((min_stock >= 0) AND (max_stock >= min_stock) AND (unit_cost >= (0)::numeric)))
);


--
-- TOC entry 225 (class 1259 OID 16536)
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id character varying(50) DEFAULT (public.gen_random_uuid())::text NOT NULL,
    customer_id character varying(50) NOT NULL,
    customer_name character varying(150) NOT NULL,
    customer_phone character varying(20) NOT NULL,
    customer_email character varying(150),
    shipping_address text NOT NULL,
    total numeric(15,2) DEFAULT 0 NOT NULL,
    payment_method character varying(50) DEFAULT 'COD'::character varying NOT NULL,
    payment_status character varying(20) DEFAULT 'unpaid'::character varying NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT orders_check CHECK ((((status)::text <> 'completed'::text) OR ((payment_status)::text = 'paid'::text))),
    CONSTRAINT orders_check1 CHECK ((((status)::text <> 'cancelled'::text) OR ((payment_status)::text = 'unpaid'::text))),
    CONSTRAINT orders_payment_method_check CHECK (((payment_method)::text = 'COD'::text)),
    CONSTRAINT orders_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['paid'::character varying, 'unpaid'::character varying])::text[]))),
    CONSTRAINT orders_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'shipping'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT orders_total_check CHECK ((total >= (0)::numeric))
);


--
-- TOC entry 223 (class 1259 OID 16484)
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id character varying(50) DEFAULT (public.gen_random_uuid())::text NOT NULL,
    name character varying(255) NOT NULL,
    category character varying(50) NOT NULL,
    brand character varying(100) NOT NULL,
    price numeric(15,2) DEFAULT 0 NOT NULL,
    original_price numeric(15,2) DEFAULT 0 NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    warranty character varying(100),
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    specs text,
    image_url text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT products_price_check CHECK ((price >= (0)::numeric)),
    CONSTRAINT products_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'out_of_stock'::character varying, 'draft'::character varying])::text[]))),
    CONSTRAINT products_stock_check CHECK ((stock >= 0))
);


--
-- TOC entry 228 (class 1259 OID 16608)
-- Name: dashboard_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.dashboard_summary AS
 SELECT ( SELECT count(*) AS count
           FROM public.customers) AS customers_count,
    ( SELECT count(*) AS count
           FROM public.products) AS products_count,
    ( SELECT count(*) AS count
           FROM public.orders) AS orders_count,
    ( SELECT COALESCE(sum(orders.total), (0)::numeric) AS "coalesce"
           FROM public.orders
          WHERE (((orders.status)::text = 'completed'::text) AND ((orders.payment_status)::text = 'paid'::text))) AS revenue,
    ( SELECT count(*) AS count
           FROM public.inventory
          WHERE (inventory.current_stock = 0)) AS out_of_stock,
    ( SELECT count(*) AS count
           FROM public.inventory
          WHERE ((inventory.current_stock >= 1) AND (inventory.current_stock <= inventory.min_stock))) AS low_stock;


--
-- TOC entry 227 (class 1259 OID 16570)
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id character varying(50) NOT NULL,
    sku character varying(50) NOT NULL,
    name character varying(255) NOT NULL,
    price numeric(15,2) NOT NULL,
    qty integer NOT NULL,
    CONSTRAINT order_items_qty_check CHECK ((qty > 0))
);


--
-- TOC entry 226 (class 1259 OID 16569)
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.order_items ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.order_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 222 (class 1259 OID 16457)
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    customer_id character varying(50),
    email character varying(150) NOT NULL,
    password_hash text NOT NULL,
    role character varying(10) DEFAULT 'user'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_check CHECK (((((role)::text = 'admin'::text) AND (customer_id IS NULL)) OR (((role)::text = 'user'::text) AND (customer_id IS NOT NULL)))),
    CONSTRAINT users_email_check CHECK ((((email)::text = btrim((email)::text)) AND (POSITION(('@'::text) IN (email)) > 1))),
    CONSTRAINT users_password_hash_check CHECK ((length(password_hash) >= 60)),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['user'::character varying, 'admin'::character varying])::text[])))
);


--
-- TOC entry 221 (class 1259 OID 16456)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.users ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 5178 (class 0 OID 16614)
-- Dependencies: 230
-- Data for Name: cart_items; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.cart_items OVERRIDING SYSTEM VALUE VALUES (1, 'f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'PCM-VGA-941', 2, '2026-12-17 18:04:07.463507', '2026-12-17 18:05:40.907805');
INSERT INTO public.cart_items OVERRIDING SYSTEM VALUE VALUES (2, 'f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'PRD-002', 3, '2026-12-17 18:04:16.388739', '2026-12-17 18:05:42.043269');


--
-- TOC entry 5169 (class 0 OID 16429)
-- Dependencies: 220
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.customers VALUES ('f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'Nhung', 'nhung@gmail.com', '0382158954', 'Standard', 0.00, 2, 'active', '2026-12-17 14:55:47.379928', '2026-12-17 22:47:21.450699', '123 Ngô Mây, Quy Nhơn, Gia Lai');


--
-- TOC entry 5173 (class 0 OID 16508)
-- Dependencies: 224
-- Data for Name: inventory; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.inventory VALUES ('PRD-002', 'PRD-002', 'AMD Ryzen 7 7800X3D', 'CPU', NULL, 8, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PRD-004', 'PRD-004', 'MSI MAG B760M MORTAR WIFI II DDR5', 'Mainboard', NULL, 12, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PRD-005', 'PRD-005', 'Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz', 'RAM', NULL, 0, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PCM-VGA-941', 'PCM-VGA-941', 'SAMSUNG MG92313', 'VGA', NULL, 10, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PRD-003', 'PRD-003', 'ASUS ROG Strix GeForce RTX 4070 Ti SUPER 16GB', 'VGA', NULL, 3, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PRD-001', 'PRD-001', 'Intel Core i7-14700K', 'CPU', NULL, 14, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');
INSERT INTO public.inventory VALUES ('PRD-006', 'PRD-006', 'Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2', 'SSD', NULL, 24, 5, 100, 0.00, NULL, '2026-12-17 13:46:12.048229');


--
-- TOC entry 5176 (class 0 OID 16570)
-- Dependencies: 227
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.order_items OVERRIDING SYSTEM VALUE VALUES (1, 'f7d7ec4e-261f-48c3-b9c6-5bccbb1ef42c', 'PRD-003', 'ASUS ROG Strix GeForce RTX 4070 Ti SUPER 16GB', 26990000.00, 1);
INSERT INTO public.order_items OVERRIDING SYSTEM VALUE VALUES (2, 'e885912e-18d4-41fe-8f43-0a01d37084b6', 'PRD-001', 'Intel Core i7-14700K', 10290000.00, 1);
INSERT INTO public.order_items OVERRIDING SYSTEM VALUE VALUES (3, 'e885912e-18d4-41fe-8f43-0a01d37084b6', 'PRD-006', 'Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2', 2850000.00, 1);


--
-- TOC entry 5174 (class 0 OID 16536)
-- Dependencies: 225
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.orders VALUES ('f7d7ec4e-261f-48c3-b9c6-5bccbb1ef42c', 'f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'Nhung', '0382158954', 'nhung@gmail.com', '123 Ngô Mây, Quy Nhơn', 26990000.00, 'COD', 'unpaid', 'pending', 'giao tận nhà', '2026-12-17 22:27:33.57714');
INSERT INTO public.orders VALUES ('e885912e-18d4-41fe-8f43-0a01d37084b6', 'f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'Nhất Hải', '0382158954', 'nhung@gmail.com', '90 Nguyễn Huệ, Gia Lai', 13140000.00, 'COD', 'unpaid', 'pending', 'giao buổi sáng', '2026-12-17 22:47:21.450699');


--
-- TOC entry 5172 (class 0 OID 16484)
-- Dependencies: 223
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.products VALUES ('PRD-002', 'AMD Ryzen 7 7800X3D', 'CPU', 'AMD', 10890000.00, 11900000.00, 8, '36 tháng', 'active', '8 nhân 16 luồng, 96MB L3 Cache, Socket AM5', 'https://placehold.co/400x400?text=7800X3D', '2026-12-02 14:07:28.94519');
INSERT INTO public.products VALUES ('PRD-004', 'MSI MAG B760M MORTAR WIFI II DDR5', 'Mainboard', 'MSI', 4690000.00, 5190000.00, 12, '36 tháng', 'active', 'Socket LGA1700, 4x DDR5, Wi-Fi 6E', 'https://placehold.co/400x400?text=B760M', '2026-12-02 14:07:28.94519');
INSERT INTO public.products VALUES ('PRD-005', 'Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz', 'RAM', 'Corsair', 3290000.00, 3690000.00, 0, '36 tháng', 'out_of_stock', 'DDR5, Bus 6000MHz, CL36, Intel XMP 3.0', 'https://placehold.co/400x400?text=Corsair+DDR5', '2026-12-02 14:07:28.94519');
INSERT INTO public.products VALUES ('PCM-VGA-941', 'SAMSUNG MG92313', 'VGA', 'ASUS', 100000000.00, 100000000.00, 10, '36 tháng', 'active', '', '', '2026-12-02 20:07:34.703074');
INSERT INTO public.products VALUES ('PRD-003', 'ASUS ROG Strix GeForce RTX 4070 Ti SUPER 16GB', 'VGA', 'ASUS', 26990000.00, 28500000.00, 3, '36 tháng', 'active', '16GB GDDR6X, 256-bit, DLSS 3.5', 'https://placehold.co/400x400?text=RTX+4070TiS', '2026-12-02 14:07:28.94519');
INSERT INTO public.products VALUES ('PRD-001', 'Intel Core i7-14700K', 'CPU', 'Intel', 10290000.00, 11500000.00, 14, '36 tháng', 'active', '20 nhân 28 luồng, Turbo 5.6GHz, LGA1700', 'https://placehold.co/400x400?text=i7-14700K', '2026-12-02 14:07:28.94519');
INSERT INTO public.products VALUES ('PRD-006', 'Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2', 'SSD', 'Samsung', 2850000.00, 3200000.00, 24, '60 tháng', 'active', 'Đọc 7450MB/s, Ghi 6900MB/s, M.2 2280', 'https://placehold.co/400x400?text=990+PRO', '2026-12-02 14:07:28.94519');


--
-- TOC entry 5171 (class 0 OID 16457)
-- Dependencies: 222
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users OVERRIDING SYSTEM VALUE VALUES (2, 'f0ae4d92-6a80-4313-89d2-3d1a151cd889', 'nhung@gmail.com', '$2b$12$ZZ/BgWf4g5M.gVUchzncDuIqVA78DCQL2FHlk2NKN01fGtaVxWWn.', 'user', '2026-12-17 14:55:47.379928+07');
INSERT INTO public.users OVERRIDING SYSTEM VALUE VALUES (1, NULL, 'admin@pcmarket.local', '$2a$12$yAMUloKZqY3JRsq3z84dAeLxEaUGQaUHLdxDxnz92RTEDsU5ais8W', 'admin', '2026-12-17 13:46:12.048229+07');


--
-- TOC entry 5185 (class 0 OID 0)
-- Dependencies: 229
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cart_items_id_seq', 9, true);


--
-- TOC entry 5186 (class 0 OID 0)
-- Dependencies: 226
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.order_items_id_seq', 3, true);


--
-- TOC entry 5187 (class 0 OID 0)
-- Dependencies: 221
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 2, true);


--
-- TOC entry 5006 (class 2606 OID 16630)
-- Name: cart_items cart_items_customer_id_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_customer_id_product_id_key UNIQUE (customer_id, product_id);


--
-- TOC entry 5008 (class 2606 OID 16628)
-- Name: cart_items cart_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_pkey PRIMARY KEY (id);


--
-- TOC entry 4980 (class 2606 OID 16453)
-- Name: customers customers_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_email_key UNIQUE (email);


--
-- TOC entry 4982 (class 2606 OID 16455)
-- Name: customers customers_id_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_id_email_key UNIQUE (id, email);


--
-- TOC entry 4984 (class 2606 OID 16451)
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- TOC entry 4993 (class 2606 OID 16528)
-- Name: inventory inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory
    ADD CONSTRAINT inventory_pkey PRIMARY KEY (sku);


--
-- TOC entry 4995 (class 2606 OID 16530)
-- Name: inventory inventory_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory
    ADD CONSTRAINT inventory_product_id_key UNIQUE (product_id);


--
-- TOC entry 5002 (class 2606 OID 16583)
-- Name: order_items order_items_order_id_sku_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_sku_key UNIQUE (order_id, sku);


--
-- TOC entry 5004 (class 2606 OID 16581)
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- TOC entry 4999 (class 2606 OID 16563)
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- TOC entry 4991 (class 2606 OID 16507)
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- TOC entry 4986 (class 2606 OID 16476)
-- Name: users users_customer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_customer_id_key UNIQUE (customer_id);


--
-- TOC entry 4989 (class 2606 OID 16474)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4978 (class 1259 OID 16483)
-- Name: customers_email_ci; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX customers_email_ci ON public.customers USING btree (lower((email)::text));


--
-- TOC entry 5000 (class 1259 OID 16596)
-- Name: items_by_product; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX items_by_product ON public.order_items USING btree (sku);


--
-- TOC entry 4996 (class 1259 OID 16594)
-- Name: orders_by_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_by_customer ON public.orders USING btree (customer_id, created_at DESC);


--
-- TOC entry 4997 (class 1259 OID 16595)
-- Name: orders_by_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_by_status ON public.orders USING btree (status, created_at DESC);


--
-- TOC entry 4987 (class 1259 OID 16482)
-- Name: users_email_ci; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_ci ON public.users USING btree (lower((email)::text));


--
-- TOC entry 5018 (class 2620 OID 16602)
-- Name: inventory inventory_consistency; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER inventory_consistency BEFORE INSERT OR UPDATE ON public.inventory FOR EACH ROW EXECUTE FUNCTION public.check_inventory_copy();


--
-- TOC entry 5016 (class 2620 OID 16600)
-- Name: products inventory_copy; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER inventory_copy AFTER INSERT OR UPDATE OF stock, name, category ON public.products FOR EACH ROW EXECUTE FUNCTION public.sync_inventory();


--
-- TOC entry 5019 (class 2620 OID 16606)
-- Name: orders order_status_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER order_status_change BEFORE UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.order_transition();


--
-- TOC entry 5017 (class 2620 OID 16598)
-- Name: products stock_status; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER stock_status BEFORE INSERT OR UPDATE OF stock, status ON public.products FOR EACH ROW EXECUTE FUNCTION public.normalize_stock();


--
-- TOC entry 5020 (class 2620 OID 16642)
-- Name: cart_items trg_cart_items_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_cart_items_updated_at BEFORE UPDATE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION public.cart_items_touch_updated_at();


--
-- TOC entry 5014 (class 2606 OID 16631)
-- Name: cart_items cart_items_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- TOC entry 5015 (class 2606 OID 16636)
-- Name: cart_items cart_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart_items
    ADD CONSTRAINT cart_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- TOC entry 5010 (class 2606 OID 16531)
-- Name: inventory inventory_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory
    ADD CONSTRAINT inventory_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- TOC entry 5012 (class 2606 OID 16584)
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id);


--
-- TOC entry 5013 (class 2606 OID 16589)
-- Name: order_items order_items_sku_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_sku_fkey FOREIGN KEY (sku) REFERENCES public.products(id);


--
-- TOC entry 5011 (class 2606 OID 16564)
-- Name: orders orders_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- TOC entry 5009 (class 2606 OID 16477)
-- Name: users users_customer_id_email_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_customer_id_email_fkey FOREIGN KEY (customer_id, email) REFERENCES public.customers(id, email) ON UPDATE CASCADE;


-- Completed on 2026-12-17 23:05:17

--
-- PostgreSQL database dump complete
--

\unrestrict 6HHE3BXy2W1NzPxu2lAauNltPi0yu0exDpv0XMy1mXeQYgiX09MwAJudq3npS5W

