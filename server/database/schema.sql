
-- =========================================
-- 1. ENUMS
-- =========================================

CREATE TYPE order_status AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'APPROVED',
    'REJECTED'
);

CREATE TYPE extraction_method AS ENUM (
    'text_layer',
    'manual'
);

CREATE TYPE history_action AS ENUM (
    'SUBMIT',
    'APPROVE',
    'REJECT',
    'RESUBMIT'
);


-- =========================================
-- 2. USERS TABLE
-- =========================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    username TEXT UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    roles TEXT[] NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_roles CHECK (
        cardinality(roles) > 0
        AND roles <@ ARRAY[
            'creator', 'approver'
        ]::TEXT[]
        AND array_position(roles, NULL) IS NULL
    )
);


-- =========================================
-- 3. ORDERS TABLE
-- =========================================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    po_number TEXT UNIQUE,

    po_date DATE,

    vendor_name TEXT,

    document_total_paise BIGINT CHECK (
        document_total_paise >= 0
    ),

    status order_status NOT NULL DEFAULT 'DRAFT',

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    pdf_path TEXT NOT NULL,

    extraction_method extraction_method
        NOT NULL DEFAULT 'manual',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT normalized_po_number CHECK (
        po_number IS NULL OR (
            po_number = UPPER(BTRIM(po_number))
            AND po_number <> ''
        )
    ),

    CONSTRAINT required_order_fields CHECK (
        status = 'DRAFT'
        OR (
            po_number IS NOT NULL
            AND po_date IS NOT NULL
            AND vendor_name IS NOT NULL
            AND BTRIM(vendor_name) <> ''
            AND document_total_paise IS NOT NULL
        )
    )
);


-- =========================================
-- 4. LINE ITEMS TABLE
-- =========================================

CREATE TABLE line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    sku TEXT NOT NULL,

    description TEXT NOT NULL,

    quantity INTEGER NOT NULL CHECK (
        quantity > 0
    ),

    unit_price_paise BIGINT NOT NULL CHECK (
        unit_price_paise > 0
    ),

    line_total_paise BIGINT NOT NULL CHECK (
        line_total_paise >= 0
    ),

    position INTEGER NOT NULL CHECK (
        position > 0
    ),

    UNIQUE (order_id, position)
);


-- =========================================
-- 5. HISTORY TABLE
-- =========================================

CREATE TABLE history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    actor_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    action history_action NOT NULL,

    previous_status order_status NOT NULL,

    new_status order_status NOT NULL,

    remark TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT rejection_reason_required CHECK (
        action <> 'REJECT'
        OR (
            remark IS NOT NULL
            AND BTRIM(remark) <> ''
        )
    ),

    CONSTRAINT valid_history_transition CHECK (
        (
            action = 'SUBMIT'
            AND previous_status = 'DRAFT'
            AND new_status = 'SUBMITTED'
        )
        OR (
            action = 'APPROVE'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'APPROVED'
        )
        OR (
            action = 'REJECT'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'REJECTED'
        )
        OR (
            action = 'RESUBMIT'
            AND previous_status = 'REJECTED'
            AND new_status = 'SUBMITTED'
        )
    )
);


-- =========================================
-- 6. INDEXES
-- =========================================

CREATE INDEX idx_orders_created_by
ON orders(created_by);

CREATE INDEX idx_orders_status
ON orders(status);

CREATE INDEX idx_history_order_id
ON history(order_id, created_at);

CREATE INDEX idx_history_actor_id
ON history(actor_id);


-- =========================================
-- 7. AUTOMATIC TIMESTAMP UPDATE
-- =========================================

CREATE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- =========================================
-- 8. PROTECT ACTION HISTORY
-- =========================================

CREATE FUNCTION protect_history()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'History cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER history_append_only
BEFORE UPDATE OR DELETE ON history
FOR EACH ROW
EXECUTE FUNCTION protect_history();


-- =========================================
-- 9. DATABASE ACCESS SECURITY
-- =========================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    users, orders, line_items, history
FROM anon, authenticated;
