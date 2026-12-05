import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1796407363679 implements MigrationInterface {
  name = 'InitSchema1796407363679';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "positions" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "code" character varying(30) NOT NULL, "name" character varying(100) NOT NULL, "description" text, CONSTRAINT "UQ_e21258bdc3692b44960c623940f" UNIQUE ("code"), CONSTRAINT "PK_17e4e62ccd5749b289ae3fae6f3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "employees" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "salary" numeric(14,2) NOT NULL DEFAULT '0', "hired_at" date NOT NULL DEFAULT ('now'::text)::date, "is_active" boolean NOT NULL DEFAULT true, "user_id" uuid NOT NULL, "position_id" integer NOT NULL, CONSTRAINT "REL_2d83c53c3e553a48dadb9722e3" UNIQUE ("user_id"), CONSTRAINT "PK_b9535a98350d5b26e7eb0c26af4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "full_name" character varying(100) NOT NULL, "phone" character varying(15), "avatar_url" character varying(255), "role" character varying(20) NOT NULL DEFAULT 'CUSTOMER', "status" character varying(20) NOT NULL DEFAULT 'ACTIVE', "refresh_token_hash" character varying(64), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "brands" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "slug" character varying(120) NOT NULL, "logo_url" character varying(255), "description" text, CONSTRAINT "UQ_96db6bbbaa6f23cad26871339b6" UNIQUE ("name"), CONSTRAINT "UQ_b15428f362be2200922952dc268" UNIQUE ("slug"), CONSTRAINT "PK_b0c437120b624da1034a81fc561" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "slug" character varying(120) NOT NULL, "description" text, CONSTRAINT "UQ_8b0be371d28245da6e4f4b61878" UNIQUE ("name"), CONSTRAINT "UQ_420d9f679d41281f282f5bc7d09" UNIQUE ("slug"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "description" text, "specs" jsonb, "warranty_months" smallint NOT NULL DEFAULT '12', "is_active" boolean NOT NULL DEFAULT true, "sort_order" integer NOT NULL DEFAULT '0', "brand_id" integer NOT NULL, "category_id" integer NOT NULL, CONSTRAINT "UQ_4c9fb58de893725258746385e16" UNIQUE ("name"), CONSTRAINT "UQ_464f927ae360106b783ed0b4106" UNIQUE ("slug"), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "prices" ("product_sku_id" integer NOT NULL, "begin_at" TIMESTAMP WITH TIME ZONE NOT NULL, "selling_price" numeric(14,2) NOT NULL, "display_price" numeric(14,2) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_by" uuid, CONSTRAINT "PK_e5581f7546763b64fa0e988dc97" PRIMARY KEY ("product_sku_id", "begin_at"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "product_skus" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "sku_code" character varying(50) NOT NULL, "name" character varying(255) NOT NULL, "attributes" jsonb, "image_url" character varying(255), "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_53728b0ae1ed2d574fb0b597065" UNIQUE ("sku_code"), CONSTRAINT "PK_2acf028b6a5492960021db0273a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "spu_sku_mapping" ("spu_id" integer NOT NULL, "sku_id" integer NOT NULL, CONSTRAINT "PK_dfc05725b66a4cc77f12cde9bdc" PRIMARY KEY ("spu_id", "sku_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_spu_sku_mapping_sku_id" ON "spu_sku_mapping" ("sku_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "suppliers" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "phone" character varying(15), "email" character varying(100), "address" text, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_5b5720d9645cee7396595a16c93" UNIQUE ("name"), CONSTRAINT "PK_b70ac51766a9e3144f778cfe81e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "invoices" ("id" SERIAL NOT NULL, "invoice_code" character varying(50) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "tax_code" character varying(20) NOT NULL, "order_id" integer, "employee_id" integer, CONSTRAINT "UQ_990e8735a3595990a98fb52efaf" UNIQUE ("invoice_code"), CONSTRAINT "REL_ea83c3b911906a3578de2340fd" UNIQUE ("order_id"), CONSTRAINT "PK_668cef7c22a427fd822cc1be3ce" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_status_enum" AS ENUM('PENDING', 'CANCELED', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'DELIVERED', 'COMPLETED', 'RETURNED', 'REFUNDED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "orders" ("id" SERIAL NOT NULL, "status" "public"."orders_status_enum" NOT NULL DEFAULT 'PENDING', "order_type" boolean NOT NULL DEFAULT true, "shipping_address" text NOT NULL, "contact_phone" character varying(15) NOT NULL, "shipping_method" character varying(50) NOT NULL, "payment_method" character varying(50) NOT NULL, "note" text, "shipping_fee" numeric(10,2) NOT NULL DEFAULT '0', "discount" numeric NOT NULL DEFAULT '0', "postcode" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid, "employee_id" integer, CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "order_details" ("order_id" integer NOT NULL, "product_serial_id" uuid NOT NULL, "unit_price" numeric(10,2) NOT NULL DEFAULT '0', "tax" numeric(5,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_1389e72ee5e5ec0f1a4df954fe4" PRIMARY KEY ("order_id", "product_serial_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "product_serials" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "serial_number" character varying(100) NOT NULL, "product_sku_id" integer NOT NULL, "warehouse_receipt_id" integer NOT NULL, "unit_cost" numeric(14,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'AVAILABLE', CONSTRAINT "UQ_9e074ff16105b74f6043eea038f" UNIQUE ("serial_number"), CONSTRAINT "PK_37833362dcb4f82757734a1965a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0cd26958a2ff4a430d9735ecac" ON "product_serials" ("product_sku_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "purchase_order_details" ("purchase_order_id" integer NOT NULL, "product_sku_id" integer NOT NULL, "quantity" integer NOT NULL, "unit_cost" numeric(14,2) NOT NULL, CONSTRAINT "PK_e6fd2e1172555df9335f5201d01" PRIMARY KEY ("purchase_order_id", "product_sku_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "purchase_orders" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "code" character varying(20) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'DRAFT', "note" text, "ordered_at" TIMESTAMP WITH TIME ZONE, "supplier_id" integer NOT NULL, "created_by" uuid, CONSTRAINT "UQ_f96c29600a09115dd4f136ab41a" UNIQUE ("code"), CONSTRAINT "PK_05148947415204a897e8beb2553" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "warehouse_receipts" ("id" SERIAL NOT NULL, "code" character varying(20) NOT NULL, "received_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "note" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "purchase_order_id" integer NOT NULL, "received_by" uuid, CONSTRAINT "UQ_045017f7a3d59876ce15c5be586" UNIQUE ("code"), CONSTRAINT "PK_10bc34b8a5d29a0affe909a57b8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "warranties" ("id" SERIAL NOT NULL, "start_date" TIMESTAMP, "end_date" TIMESTAMP, "product_serial_id" uuid, "invoice_id" integer, CONSTRAINT "PK_62c441630f8a6ddcc4bc1ab1bc5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "warranty_details" ("warranty_id" integer NOT NULL, "received_at" TIMESTAMP NOT NULL, "returned_at" TIMESTAMP, "before_status" character varying(255) NOT NULL, "after_status" character varying(255), "employee_id" integer, CONSTRAINT "PK_4eee10fd7530c209ecf04a83e68" PRIMARY KEY ("warranty_id", "received_at"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_2d83c53c3e553a48dadb9722e38" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_8b14204e8af5e371e36b8c11e1b" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_1530a6f15d3c79d1b70be98f2be" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_9a5f6868c96e0069e699f33e124" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" ADD CONSTRAINT "FK_f81cc84a46a46bfd96da5633dc1" FOREIGN KEY ("product_sku_id") REFERENCES "product_skus"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" ADD CONSTRAINT "FK_5879308e801e468de08f01c9f05" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spu_sku_mapping" ADD CONSTRAINT "FK_d1b7b2642298dc668e564605f6a" FOREIGN KEY ("spu_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spu_sku_mapping" ADD CONSTRAINT "FK_02c79fa35c17746bf4beeb39c4f" FOREIGN KEY ("sku_id") REFERENCES "product_skus"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_ea83c3b911906a3578de2340fdf" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "FK_2bce90452b2abe8827f29831eb8" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_a922b820eeef29ac1c6800e826a" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_f8a7411077c731327ca6e0b93b6" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_details" ADD CONSTRAINT "FK_3ff3367344edec5de2355a562ee" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_details" ADD CONSTRAINT "FK_78c43bcb2d0de6d46750aa1fff6" FOREIGN KEY ("product_serial_id") REFERENCES "product_serials"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_serials" ADD CONSTRAINT "FK_392e3a295ed2e9a0eca9230b6a7" FOREIGN KEY ("product_sku_id") REFERENCES "product_skus"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_serials" ADD CONSTRAINT "FK_764c7574e2bd3aeb880f9f876c4" FOREIGN KEY ("warehouse_receipt_id") REFERENCES "warehouse_receipts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_order_details" ADD CONSTRAINT "FK_08f0d16ed60b199a4973097255d" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_order_details" ADD CONSTRAINT "FK_4994065748554f27cd7135fe586" FOREIGN KEY ("product_sku_id") REFERENCES "product_skus"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_orders" ADD CONSTRAINT "FK_d16a885aa88447ccfd010e739b0" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_orders" ADD CONSTRAINT "FK_99f44faa1ca8d7ec9ebef918b06" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warehouse_receipts" ADD CONSTRAINT "FK_006234739b38bc345a32723be4e" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warehouse_receipts" ADD CONSTRAINT "FK_9fda89d5c7ac18f59f03d177703" FOREIGN KEY ("received_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranties" ADD CONSTRAINT "FK_63f357ded4793697d36c0bb649d" FOREIGN KEY ("product_serial_id") REFERENCES "product_serials"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranties" ADD CONSTRAINT "FK_4f6b4e3a12eb88d3492848d790e" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_details" ADD CONSTRAINT "FK_0a84dbe1d0f5bf080c79b979c7f" FOREIGN KEY ("warranty_id") REFERENCES "warranties"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_details" ADD CONSTRAINT "FK_f5552ff164d57f30f1249707c23" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "warranty_details" DROP CONSTRAINT "FK_f5552ff164d57f30f1249707c23"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranty_details" DROP CONSTRAINT "FK_0a84dbe1d0f5bf080c79b979c7f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranties" DROP CONSTRAINT "FK_4f6b4e3a12eb88d3492848d790e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warranties" DROP CONSTRAINT "FK_63f357ded4793697d36c0bb649d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warehouse_receipts" DROP CONSTRAINT "FK_9fda89d5c7ac18f59f03d177703"`,
    );
    await queryRunner.query(
      `ALTER TABLE "warehouse_receipts" DROP CONSTRAINT "FK_006234739b38bc345a32723be4e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_orders" DROP CONSTRAINT "FK_99f44faa1ca8d7ec9ebef918b06"`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_orders" DROP CONSTRAINT "FK_d16a885aa88447ccfd010e739b0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_order_details" DROP CONSTRAINT "FK_4994065748554f27cd7135fe586"`,
    );
    await queryRunner.query(
      `ALTER TABLE "purchase_order_details" DROP CONSTRAINT "FK_08f0d16ed60b199a4973097255d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_serials" DROP CONSTRAINT "FK_764c7574e2bd3aeb880f9f876c4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_serials" DROP CONSTRAINT "FK_392e3a295ed2e9a0eca9230b6a7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_details" DROP CONSTRAINT "FK_78c43bcb2d0de6d46750aa1fff6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_details" DROP CONSTRAINT "FK_3ff3367344edec5de2355a562ee"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "FK_f8a7411077c731327ca6e0b93b6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "FK_a922b820eeef29ac1c6800e826a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_2bce90452b2abe8827f29831eb8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" DROP CONSTRAINT "FK_ea83c3b911906a3578de2340fdf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spu_sku_mapping" DROP CONSTRAINT "FK_02c79fa35c17746bf4beeb39c4f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spu_sku_mapping" DROP CONSTRAINT "FK_d1b7b2642298dc668e564605f6a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" DROP CONSTRAINT "FK_5879308e801e468de08f01c9f05"`,
    );
    await queryRunner.query(
      `ALTER TABLE "prices" DROP CONSTRAINT "FK_f81cc84a46a46bfd96da5633dc1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_9a5f6868c96e0069e699f33e124"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_1530a6f15d3c79d1b70be98f2be"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_8b14204e8af5e371e36b8c11e1b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "employees" DROP CONSTRAINT "FK_2d83c53c3e553a48dadb9722e38"`,
    );
    await queryRunner.query(`DROP TABLE "warranty_details"`);
    await queryRunner.query(`DROP TABLE "warranties"`);
    await queryRunner.query(`DROP TABLE "warehouse_receipts"`);
    await queryRunner.query(`DROP TABLE "purchase_orders"`);
    await queryRunner.query(`DROP TABLE "purchase_order_details"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0cd26958a2ff4a430d9735ecac"`,
    );
    await queryRunner.query(`DROP TABLE "product_serials"`);
    await queryRunner.query(`DROP TABLE "order_details"`);
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TYPE "public"."orders_status_enum"`);
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`DROP TABLE "suppliers"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_spu_sku_mapping_sku_id"`);
    await queryRunner.query(`DROP TABLE "spu_sku_mapping"`);
    await queryRunner.query(`DROP TABLE "product_skus"`);
    await queryRunner.query(`DROP TABLE "prices"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TABLE "brands"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "employees"`);
    await queryRunner.query(`DROP TABLE "positions"`);
  }
}
