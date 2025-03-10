CREATE DOMAIN posint AS INTEGER
CHECK (VALUE > 0);


CREATE TABLE SELLERS (
  abn VARCHAR(11) NOT NULL CHECK (abn ~ '^[0-9]{13}$'),
  name VARCHAR(50) NOT NULL,
  address VARCHAR(100) NOT NULL,
  primary key (abn)
);

CREATE TABLE CUSTOMERS (
  id serial,
  abn VARCHAR(11) CHECK (abn ~ '^[0-9]{13}$'),
  name VARCHAR(50) NOT NULL,
  address VARCHAR(100) NOT NULL,
  primary key (id)
);

CREATE TABLE INVOICES (
  id serial,
  seller_id VARCHAR(11) NOT NULL REFERENCES SELLERS(abn),
  customer_id integer NOT NULL REFERENCES CUSTOMERS(id),
  primary key (id)
);

CREATE TABLE PRODUCTS (
  id posint NOT NULL,
  invoice_id INTEGER REFERENCES INVOICES(id),
  description VARCHAR(200) NOT NULL,
  rate INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  primary key(id, invoice_id)
);