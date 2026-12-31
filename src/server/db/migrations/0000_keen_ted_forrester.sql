CREATE TABLE `billing_plans` (
	`id` varchar(40) NOT NULL,
	`name` varchar(100) NOT NULL,
	`monthly_price` decimal(12,2) NOT NULL DEFAULT '0.00',
	`annual_price` decimal(12,2) NOT NULL DEFAULT '0.00',
	`lifetime_price` decimal(12,2),
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`max_tours` int NOT NULL DEFAULT 20,
	`max_bookings_per_month` int NOT NULL DEFAULT 500,
	`max_staff` int NOT NULL DEFAULT 5,
	`features_json` json,
	`is_active` boolean NOT NULL DEFAULT true,
	`sort_order` int NOT NULL DEFAULT 0,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `billing_plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `communication_settings` (
	`tenant_id` varchar(64) NOT NULL,
	`email_provider` varchar(40) NOT NULL DEFAULT 'none',
	`whatsapp_provider` varchar(40) NOT NULL DEFAULT 'openwa',
	`whatsapp_enabled` boolean NOT NULL DEFAULT false,
	`sender_email` varchar(255),
	`sender_name` varchar(180),
	`admin_notification_email` varchar(255),
	`admin_notification_phone` varchar(64),
	`templates_json` json,
	`secrets_encrypted` longtext,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `communication_settings_tenant_id` PRIMARY KEY(`tenant_id`)
);
--> statement-breakpoint
CREATE TABLE `global_settings` (
	`setting_key` varchar(100) NOT NULL,
	`value_json` json NOT NULL,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `global_settings_setting_key` PRIMARY KEY(`setting_key`)
);
--> statement-breakpoint
CREATE TABLE `payment_settings` (
	`tenant_id` varchar(64) NOT NULL,
	`active_provider_id` varchar(40) DEFAULT 'bank_transfer',
	`public_config_json` json,
	`secrets_encrypted` longtext,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `payment_settings_tenant_id` PRIMARY KEY(`tenant_id`)
);
--> statement-breakpoint
CREATE TABLE `site_settings` (
	`tenant_id` varchar(64) NOT NULL,
	`site_name` varchar(180) NOT NULL DEFAULT '',
	`site_description` varchar(1000) NOT NULL DEFAULT '',
	`support_email` varchar(255),
	`support_phone` varchar(64),
	`whatsapp_number` varchar(64),
	`branding_preset` varchar(64) NOT NULL DEFAULT 'default',
	`mobile_preset` varchar(64) NOT NULL DEFAULT 'joytime-special',
	`theme_mode` enum('default','custom') NOT NULL DEFAULT 'default',
	`default_cut_off_hours` int NOT NULL DEFAULT 12,
	`plugins_json` json,
	`seo_json` json,
	`external_reviews_json` json,
	`car_rental_module_json` json,
	`joytime_customization_json` json,
	`android_app_json` json,
	`section_styles_json` json,
	`hero_and_branding_json` json,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `site_settings_tenant_id` PRIMARY KEY(`tenant_id`)
);
--> statement-breakpoint
CREATE TABLE `tenants` (
	`id` varchar(64) NOT NULL,
	`company_name` varchar(180) NOT NULL,
	`slug` varchar(100) NOT NULL,
	`custom_domain` varchar(255),
	`custom_domain_verified` boolean NOT NULL DEFAULT false,
	`is_saas` boolean NOT NULL DEFAULT false,
	`plan` varchar(40) NOT NULL DEFAULT 'starter',
	`billing_interval` enum('monthly','annual','lifetime') NOT NULL DEFAULT 'monthly',
	`status` enum('trial','active','pending','inactive','suspended') NOT NULL DEFAULT 'trial',
	`trial_ends_at` datetime,
	`subscription_id` varchar(128),
	`admin_email` varchar(255) NOT NULL,
	`primary_color` varchar(20) NOT NULL DEFAULT '#FF7A00',
	`secondary_color` varchar(20) NOT NULL DEFAULT '#1F3B1F',
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`language` varchar(10) NOT NULL DEFAULT 'en',
	`timezone` varchar(64) NOT NULL DEFAULT 'Asia/Makassar',
	`logo_url` varchar(500),
	`favicon_url` varchar(500),
	`contact_json` json,
	`manual_payment_json` json,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `tenants_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_tenants_slug` UNIQUE(`slug`),
	CONSTRAINT `uq_tenants_custom_domain` UNIQUE(`custom_domain`)
);
--> statement-breakpoint
CREATE TABLE `guides` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`supplier_id` varchar(64),
	`name` varchar(180) NOT NULL,
	`whatsapp` varchar(64) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `guides_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`token_hash` varchar(128) NOT NULL,
	`family_id` varchar(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`revoked_at` datetime,
	`ip_address` varchar(64),
	`user_agent` varchar(500),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_refresh_token_hash` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64),
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255),
	`email_verified` boolean NOT NULL DEFAULT false,
	`display_name` varchar(180) NOT NULL,
	`photo_url` varchar(500),
	`role` enum('superadmin','admin','staff','supplier','agent','customer') NOT NULL DEFAULT 'customer',
	`status` enum('active','pending','suspended') NOT NULL DEFAULT 'active',
	`permissions_json` json,
	`commission_rate` decimal(5,2),
	`discount_rate` decimal(5,2),
	`company_name` varchar(180),
	`tax_id` varchar(100),
	`phone_number` varchar(64),
	`country` varchar(100),
	`profile_meta_json` json,
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_users_tenant_email` UNIQUE(`tenant_id`,`email`)
);
--> statement-breakpoint
CREATE TABLE `verification_tokens` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64),
	`email` varchar(255) NOT NULL,
	`purpose` enum('email_verify','password_reset','otp') NOT NULL,
	`token_hash` varchar(128) NOT NULL,
	`expires_at` datetime NOT NULL,
	`consumed_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `verification_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`slug` varchar(140),
	`icon` varchar(255),
	CONSTRAINT `categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `global_addons` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` varchar(500),
	`price` decimal(12,2) NOT NULL,
	`unit` enum('per person','per booking') NOT NULL DEFAULT 'per person',
	CONSTRAINT `global_addons_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `global_transports` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(160) NOT NULL,
	`type` enum('meet','shared','private') NOT NULL DEFAULT 'private',
	`car_type` varchar(100),
	`price` decimal(12,2) NOT NULL DEFAULT '0.00',
	`price_type` enum('per_car','per_person') NOT NULL DEFAULT 'per_car',
	`max_capacity` int,
	`description` varchar(500),
	CONSTRAINT `global_transports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(160) NOT NULL,
	`featured_image` varchar(500),
	`description` varchar(1000),
	CONSTRAINT `locations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rental_vehicles` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(180) NOT NULL,
	`model` varchar(120) NOT NULL DEFAULT '',
	`brand` varchar(100) NOT NULL DEFAULT '',
	`category` varchar(64) NOT NULL DEFAULT 'standard_mpv',
	`featured_image` varchar(500),
	`images_json` json,
	`passenger_capacity` int NOT NULL DEFAULT 4,
	`luggage_capacity` int NOT NULL DEFAULT 2,
	`doors` int NOT NULL DEFAULT 4,
	`transmission` enum('automatic','manual') NOT NULL DEFAULT 'automatic',
	`fuel_type` enum('petrol','diesel','hybrid','electric') NOT NULL DEFAULT 'petrol',
	`has_ac` boolean NOT NULL DEFAULT true,
	`license_plate` varchar(40),
	`year` int,
	`status` enum('available','maintenance','booked','hidden') NOT NULL DEFAULT 'available',
	`description` mediumtext,
	`features_json` json,
	`inclusions_json` json,
	`exclusions_json` json,
	`pricing_json` json NOT NULL,
	`custom_zones_json` json,
	`addons_json` json,
	`rating` decimal(3,2) NOT NULL DEFAULT '0.00',
	`reviews_count` int NOT NULL DEFAULT 0,
	`is_popular` boolean NOT NULL DEFAULT false,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `rental_vehicles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tour_inventory` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`tour_id` varchar(64) NOT NULL,
	`service_date` date NOT NULL,
	`time_slot` varchar(32) NOT NULL DEFAULT 'daily',
	`booked_count` int NOT NULL DEFAULT 0,
	`max_capacity` int NOT NULL DEFAULT 20,
	`is_stop_sold` boolean NOT NULL DEFAULT false,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `tour_inventory_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_inventory_tour_date_slot` UNIQUE(`tenant_id`,`tour_id`,`service_date`,`time_slot`)
);
--> statement-breakpoint
CREATE TABLE `tour_labels` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(100) NOT NULL,
	`color` varchar(20),
	CONSTRAINT `tour_labels_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tour_types` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	CONSTRAINT `tour_types_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tours` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`supplier_id` varchar(64),
	`slug` varchar(200) NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` mediumtext NOT NULL,
	`location` varchar(180) NOT NULL,
	`location_id` varchar(64),
	`category_id` varchar(64),
	`tour_type_id` varchar(64),
	`duration` varchar(80) NOT NULL,
	`tour_duration_type` enum('single_day','multi_day') NOT NULL DEFAULT 'single_day',
	`booking_flow_style` enum('classic','package_modal') NOT NULL DEFAULT 'classic',
	`regular_price` decimal(12,2) NOT NULL,
	`discount_price` decimal(12,2),
	`cut_off_hours` int NOT NULL DEFAULT 0,
	`max_capacity` int,
	`slot_capacity` int,
	`featured_image` varchar(500),
	`status` enum('published','pending','draft','rejected') NOT NULL DEFAULT 'draft',
	`is_popular` boolean NOT NULL DEFAULT false,
	`rating` decimal(3,2) NOT NULL DEFAULT '0.00',
	`reviews_count` int NOT NULL DEFAULT 0,
	`packages_json` json,
	`itinerary_json` json,
	`content_json` json,
	`seo_json` json,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `tours_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_tours_tenant_slug` UNIQUE(`tenant_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `urgency_points` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` varchar(500),
	`icon` varchar(64),
	CONSTRAINT `urgency_points_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `booking_logs` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`booking_id` varchar(64) NOT NULL,
	`type` enum('status_change','note','system','assignment') NOT NULL,
	`message` text NOT NULL,
	`actor_id` varchar(64),
	`actor_name` varchar(180),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `booking_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` varchar(64) NOT NULL,
	`booking_reference` varchar(32) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`booking_type` enum('tour','rental') NOT NULL DEFAULT 'tour',
	`tour_id` varchar(64),
	`tour_title` varchar(255) NOT NULL,
	`vehicle_id` varchar(64),
	`user_id` varchar(64),
	`supplier_id` varchar(64),
	`assigned_guide_id` varchar(64),
	`service_date` date NOT NULL,
	`time_slot` varchar(32),
	`customer_name` varchar(180) NOT NULL,
	`customer_email` varchar(255) NOT NULL,
	`customer_phone` varchar(64) NOT NULL DEFAULT '',
	`customer_json` json,
	`adults_count` int NOT NULL DEFAULT 1,
	`children_count` int NOT NULL DEFAULT 0,
	`package_name` varchar(255),
	`coupon_code` varchar(64),
	`subtotal_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`agent_discount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`transport_total` decimal(12,2) NOT NULL DEFAULT '0.00',
	`merchant_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
	`supplier_earnings` decimal(12,2) NOT NULL DEFAULT '0.00',
	`total_amount` decimal(12,2) NOT NULL,
	`paid_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`status` enum('pending','confirmed','cancelled','review_required','completed') NOT NULL DEFAULT 'pending',
	`payment_method` varchar(64) NOT NULL DEFAULT 'bank_transfer',
	`payment_status` enum('pending','partial','paid','failed','refunded') NOT NULL DEFAULT 'pending',
	`payment_id` varchar(180),
	`booking_source` varchar(64) NOT NULL DEFAULT 'Direct',
	`octo_uuid` varchar(64),
	`rfid_tag` varchar(128),
	`check_in_status` enum('pending','checked_in','attended') NOT NULL DEFAULT 'pending',
	`checked_in_at` datetime,
	`waiver_status` enum('pending','signed','exempt') NOT NULL DEFAULT 'pending',
	`payout_id` varchar(64),
	`payout_status` enum('pending','queued','paid') NOT NULL DEFAULT 'pending',
	`details_json` json,
	`internal_notes` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_bookings_tenant_ref` UNIQUE(`tenant_id`,`booking_reference`),
	CONSTRAINT `uq_bookings_octo_uuid` UNIQUE(`octo_uuid`)
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`code` varchar(64) NOT NULL,
	`discount_type` enum('percentage','fixed') NOT NULL,
	`discount_value` decimal(12,2) NOT NULL,
	`min_booking_value` decimal(12,2) NOT NULL DEFAULT '0.00',
	`expiry_date` date,
	`max_uses` int,
	`used_count` int NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `coupons_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_coupons_tenant_code` UNIQUE(`tenant_id`,`code`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`scope` enum('saas_subscription','tenant_customer') NOT NULL DEFAULT 'tenant_customer',
	`booking_id` varchar(64),
	`invoice_number` varchar(64) NOT NULL,
	`issue_date` date NOT NULL,
	`due_date` date NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`status` enum('draft','unpaid','paid','overdue','cancelled') NOT NULL DEFAULT 'unpaid',
	`subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
	`discount_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`tax_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`total_amount` decimal(12,2) NOT NULL,
	`paid_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
	`balance_due` decimal(12,2) NOT NULL DEFAULT '0.00',
	`customer_json` json NOT NULL,
	`items_json` json NOT NULL,
	`payment_meta_json` json,
	`audit_logs_json` json,
	`sent_at` datetime,
	`paid_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_invoices_tenant_scope_num` UNIQUE(`tenant_id`,`scope`,`invoice_number`)
);
--> statement-breakpoint
CREATE TABLE `payouts` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`supplier_id` varchar(64) NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`status` enum('pending','completed','cancelled') NOT NULL DEFAULT 'pending',
	`payout_method_json` json,
	`reference_number` varchar(120),
	`notes` text,
	`processed_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `payouts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `signed_waivers` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`booking_id` varchar(64),
	`tour_id` varchar(64),
	`template_id` varchar(64),
	`signer_name` varchar(180) NOT NULL,
	`signer_email` varchar(255) NOT NULL,
	`signer_phone` varchar(64) NOT NULL DEFAULT '',
	`signer_country` varchar(100),
	`participants_json` json NOT NULL,
	`consents_json` json NOT NULL,
	`signature_url` mediumtext NOT NULL,
	`signed_at` datetime NOT NULL,
	`ip_address` varchar(64),
	`user_agent` varchar(500),
	`status` enum('valid','revoked') NOT NULL DEFAULT 'valid',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `signed_waivers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `waiver_templates` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`title` varchar(200) NOT NULL,
	`activity_type` varchar(40) NOT NULL DEFAULT 'adventure',
	`description` text,
	`terms_content` mediumtext NOT NULL,
	`is_default` boolean NOT NULL DEFAULT false,
	`active` boolean NOT NULL DEFAULT true,
	`requirements_json` json,
	`applied_tour_ids_json` json,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `waiver_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ai_faqs` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`question` varchar(500) NOT NULL,
	`answer` text NOT NULL,
	`category` varchar(100) NOT NULL DEFAULT 'General',
	`is_published` boolean NOT NULL DEFAULT true,
	`views` int NOT NULL DEFAULT 0,
	`helpful_count` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `ai_faqs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ai_tips` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`category` varchar(100) NOT NULL DEFAULT 'General',
	`is_published` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `ai_tips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `analytics_pageviews` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`path` varchar(500) NOT NULL,
	`referrer` varchar(500),
	`session_id` varchar(100) NOT NULL,
	`user_agent` varchar(500),
	`keywords` varchar(255),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `analytics_pageviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `appsumo_codes` (
	`id` varchar(64) NOT NULL,
	`code` varchar(120) NOT NULL,
	`tier` int NOT NULL DEFAULT 1,
	`status` enum('available','redeemed','revoked') NOT NULL DEFAULT 'available',
	`redeemed_tenant_id` varchar(64),
	`redeemed_email` varchar(255),
	`redeemed_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `appsumo_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_appsumo_code` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `blog_posts` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64),
	`is_saas` boolean NOT NULL DEFAULT false,
	`slug` varchar(200) NOT NULL,
	`title` varchar(255) NOT NULL,
	`excerpt` text,
	`content` mediumtext NOT NULL,
	`featured_image` varchar(500),
	`category` varchar(100),
	`tags_json` json,
	`author` varchar(120),
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`seo_json` json,
	`published_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `blog_posts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_posts_tenant_slug` UNIQUE(`tenant_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `channel_connections` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`channel` varchar(64) NOT NULL,
	`api_key_hash` varchar(128) NOT NULL,
	`config_encrypted` longtext,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `channel_connections_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_channel_key_hash` UNIQUE(`api_key_hash`)
);
--> statement-breakpoint
CREATE TABLE `demo_leads` (
	`id` varchar(64) NOT NULL,
	`name` varchar(180) NOT NULL,
	`email` varchar(255) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `demo_leads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `email_logs` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64),
	`type` varchar(100) NOT NULL,
	`recipient` varchar(255) NOT NULL,
	`provider` varchar(40) NOT NULL,
	`status` varchar(32) NOT NULL,
	`error_message` text,
	`metadata_json` json,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `email_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`user_id` varchar(64),
	`user_name` varchar(180) NOT NULL,
	`user_email` varchar(255) NOT NULL,
	`user_phone` varchar(64),
	`plan_title` varchar(255) NOT NULL DEFAULT '',
	`summary` text,
	`itinerary_json` json,
	`form_data_json` json,
	`status` enum('new','followed_up','converted','cancelled') NOT NULL DEFAULT 'new',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `inquiries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64),
	`uploaded_by` varchar(64),
	`original_name` varchar(255) NOT NULL,
	`mime_type` varchar(100) NOT NULL,
	`size_bytes` int NOT NULL,
	`storage_key` varchar(500) NOT NULL,
	`public_url` varchar(500) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `media_assets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` mediumtext,
	`is_landing_page` boolean NOT NULL DEFAULT false,
	`sections_json` json,
	`seo_json` json,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_pages_tenant_slug` UNIQUE(`tenant_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `popups` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`title` varchar(200) NOT NULL,
	`content` text NOT NULL,
	`image_url` varchar(500),
	`cta_text` varchar(100),
	`cta_link` varchar(500),
	`is_active` boolean NOT NULL DEFAULT false,
	`display_delay` int NOT NULL DEFAULT 5,
	`type` enum('newsletter','promotion','info') NOT NULL DEFAULT 'promotion',
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `popups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`inquiry_id` varchar(64),
	`title` varchar(255) NOT NULL,
	`customer_json` json NOT NULL,
	`content_json` json NOT NULL,
	`status` enum('draft','sent','accepted','declined') NOT NULL DEFAULT 'draft',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `proposals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`tour_id` varchar(64),
	`user_id` varchar(64),
	`user_name` varchar(180) NOT NULL,
	`user_photo` varchar(500),
	`nationality` varchar(100),
	`tour_date` varchar(32),
	`rating` tinyint NOT NULL,
	`title` varchar(200),
	`comment` text NOT NULL,
	`images_json` json,
	`platform` varchar(40) NOT NULL DEFAULT 'direct',
	`external_url` varchar(500),
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`is_verified` boolean NOT NULL DEFAULT false,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `saved_itineraries` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`plan_title` varchar(255) NOT NULL,
	`summary` text,
	`itinerary_json` json NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `saved_itineraries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_ticket_messages` (
	`id` varchar(64) NOT NULL,
	`ticket_id` varchar(64) NOT NULL,
	`sender_id` varchar(64) NOT NULL,
	`sender_name` varchar(180) NOT NULL,
	`sender_role` enum('customer','admin') NOT NULL,
	`body` text NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `support_ticket_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_tickets` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`user_id` varchar(64),
	`user_name` varchar(180) NOT NULL,
	`user_email` varchar(255) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`category` varchar(64) NOT NULL DEFAULT 'General Inquiry',
	`status` enum('open','replied','pending','closed') NOT NULL DEFAULT 'open',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `support_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_logs` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64),
	`source` varchar(64) NOT NULL,
	`event_type` varchar(120) NOT NULL,
	`status_code` int NOT NULL DEFAULT 200,
	`signature_valid` boolean NOT NULL DEFAULT false,
	`payload_json` json,
	`response_json` json,
	`retry_count` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `webhook_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `whatsapp_chats` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`chat_id` varchar(128) NOT NULL,
	`contact_name` varchar(180) NOT NULL,
	`session_id` varchar(100),
	`last_message_json` json,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `whatsapp_chats_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_wa_chats_tenant_chat` UNIQUE(`tenant_id`,`chat_id`)
);
--> statement-breakpoint
CREATE TABLE `whatsapp_messages` (
	`id` varchar(64) NOT NULL,
	`tenant_id` varchar(64) NOT NULL,
	`chat_id` varchar(128) NOT NULL,
	`external_msg_id` varchar(128),
	`from_number` varchar(64) NOT NULL,
	`to_number` varchar(64) NOT NULL,
	`body` text NOT NULL,
	`direction` enum('incoming','outgoing') NOT NULL,
	`from_me` boolean NOT NULL DEFAULT false,
	`msg_timestamp` bigint NOT NULL,
	`session_id` varchar(100),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `whatsapp_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `communication_settings` ADD CONSTRAINT `communication_settings_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payment_settings` ADD CONSTRAINT `payment_settings_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `site_settings` ADD CONSTRAINT `site_settings_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `guides` ADD CONSTRAINT `guides_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `guides` ADD CONSTRAINT `guides_supplier_id_users_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `verification_tokens` ADD CONSTRAINT `verification_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `categories` ADD CONSTRAINT `categories_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `global_addons` ADD CONSTRAINT `global_addons_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `global_transports` ADD CONSTRAINT `global_transports_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `locations` ADD CONSTRAINT `locations_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `rental_vehicles` ADD CONSTRAINT `rental_vehicles_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tour_inventory` ADD CONSTRAINT `tour_inventory_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tour_inventory` ADD CONSTRAINT `tour_inventory_tour_id_tours_id_fk` FOREIGN KEY (`tour_id`) REFERENCES `tours`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tour_labels` ADD CONSTRAINT `tour_labels_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tour_types` ADD CONSTRAINT `tour_types_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tours` ADD CONSTRAINT `tours_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tours` ADD CONSTRAINT `tours_supplier_id_users_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `urgency_points` ADD CONSTRAINT `urgency_points_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `booking_logs` ADD CONSTRAINT `booking_logs_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `booking_logs` ADD CONSTRAINT `booking_logs_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_tour_id_tours_id_fk` FOREIGN KEY (`tour_id`) REFERENCES `tours`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_vehicle_id_rental_vehicles_id_fk` FOREIGN KEY (`vehicle_id`) REFERENCES `rental_vehicles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_supplier_id_users_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_assigned_guide_id_guides_id_fk` FOREIGN KEY (`assigned_guide_id`) REFERENCES `guides`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookings` ADD CONSTRAINT `bookings_payout_id_payouts_id_fk` FOREIGN KEY (`payout_id`) REFERENCES `payouts`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `coupons` ADD CONSTRAINT `coupons_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payouts` ADD CONSTRAINT `payouts_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payouts` ADD CONSTRAINT `payouts_supplier_id_users_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `signed_waivers` ADD CONSTRAINT `signed_waivers_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `signed_waivers` ADD CONSTRAINT `signed_waivers_booking_id_bookings_id_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `signed_waivers` ADD CONSTRAINT `signed_waivers_template_id_waiver_templates_id_fk` FOREIGN KEY (`template_id`) REFERENCES `waiver_templates`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `waiver_templates` ADD CONSTRAINT `waiver_templates_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ai_faqs` ADD CONSTRAINT `ai_faqs_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ai_tips` ADD CONSTRAINT `ai_tips_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `analytics_pageviews` ADD CONSTRAINT `analytics_pageviews_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `appsumo_codes` ADD CONSTRAINT `appsumo_codes_redeemed_tenant_id_tenants_id_fk` FOREIGN KEY (`redeemed_tenant_id`) REFERENCES `tenants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `blog_posts` ADD CONSTRAINT `blog_posts_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `channel_connections` ADD CONSTRAINT `channel_connections_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `email_logs` ADD CONSTRAINT `email_logs_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `media_assets` ADD CONSTRAINT `media_assets_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pages` ADD CONSTRAINT `pages_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `popups` ADD CONSTRAINT `popups_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `proposals` ADD CONSTRAINT `proposals_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `proposals` ADD CONSTRAINT `proposals_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_tour_id_tours_id_fk` FOREIGN KEY (`tour_id`) REFERENCES `tours`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `saved_itineraries` ADD CONSTRAINT `saved_itineraries_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `saved_itineraries` ADD CONSTRAINT `saved_itineraries_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_ticket_messages` ADD CONSTRAINT `support_ticket_messages_ticket_id_support_tickets_id_fk` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `webhook_logs` ADD CONSTRAINT `webhook_logs_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `whatsapp_chats` ADD CONSTRAINT `whatsapp_chats_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `whatsapp_messages` ADD CONSTRAINT `whatsapp_messages_tenant_id_tenants_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_tenants_status` ON `tenants` (`status`);--> statement-breakpoint
CREATE INDEX `idx_guides_tenant_active` ON `guides` (`tenant_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_refresh_family` ON `refresh_tokens` (`family_id`);--> statement-breakpoint
CREATE INDEX `idx_refresh_user` ON `refresh_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_users_email` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `idx_users_tenant_role` ON `users` (`tenant_id`,`role`);--> statement-breakpoint
CREATE INDEX `idx_verif_token_hash` ON `verification_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_verif_email_purpose` ON `verification_tokens` (`email`,`purpose`);--> statement-breakpoint
CREATE INDEX `idx_categories_tenant` ON `categories` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_global_addons_tenant` ON `global_addons` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_global_transports_tenant` ON `global_transports` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_locations_tenant` ON `locations` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_rentals_tenant_status` ON `rental_vehicles` (`tenant_id`,`status`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_tour_labels_tenant` ON `tour_labels` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_tour_types_tenant` ON `tour_types` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_tours_tenant_status` ON `tours` (`tenant_id`,`status`,`is_popular`);--> statement-breakpoint
CREATE INDEX `idx_tours_supplier` ON `tours` (`tenant_id`,`supplier_id`);--> statement-breakpoint
CREATE INDEX `idx_urgency_points_tenant` ON `urgency_points` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `idx_booking_logs_booking` ON `booking_logs` (`booking_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_bookings_tenant_date` ON `bookings` (`tenant_id`,`service_date`,`status`);--> statement-breakpoint
CREATE INDEX `idx_bookings_tracker` ON `bookings` (`booking_reference`,`customer_email`);--> statement-breakpoint
CREATE INDEX `idx_bookings_rfid` ON `bookings` (`tenant_id`,`rfid_tag`);--> statement-breakpoint
CREATE INDEX `idx_bookings_supplier` ON `bookings` (`tenant_id`,`supplier_id`,`payout_status`);--> statement-breakpoint
CREATE INDEX `idx_bookings_payment` ON `bookings` (`payment_id`);--> statement-breakpoint
CREATE INDEX `idx_invoices_tenant_status` ON `invoices` (`tenant_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_payouts_tenant_supplier` ON `payouts` (`tenant_id`,`supplier_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_signed_waivers_tenant_booking` ON `signed_waivers` (`tenant_id`,`booking_id`);--> statement-breakpoint
CREATE INDEX `idx_signed_waivers_email` ON `signed_waivers` (`tenant_id`,`signer_email`);--> statement-breakpoint
CREATE INDEX `idx_waiver_tpl_tenant` ON `waiver_templates` (`tenant_id`,`active`);--> statement-breakpoint
CREATE INDEX `idx_ai_faqs_tenant` ON `ai_faqs` (`tenant_id`,`is_published`);--> statement-breakpoint
CREATE INDEX `idx_ai_tips_tenant` ON `ai_tips` (`tenant_id`,`is_published`);--> statement-breakpoint
CREATE INDEX `idx_pv_tenant_date` ON `analytics_pageviews` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_posts_status` ON `blog_posts` (`tenant_id`,`is_saas`,`status`);--> statement-breakpoint
CREATE INDEX `idx_channel_conn_tenant` ON `channel_connections` (`tenant_id`,`channel`);--> statement-breakpoint
CREATE INDEX `idx_email_logs_tenant_date` ON `email_logs` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_inquiries_tenant_status` ON `inquiries` (`tenant_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_media_tenant_date` ON `media_assets` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_popups_tenant_active` ON `popups` (`tenant_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_proposals_tenant` ON `proposals` (`tenant_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_reviews_tenant_tour_status` ON `reviews` (`tenant_id`,`tour_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_saved_itin_user` ON `saved_itineraries` (`tenant_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_ticket_msgs_ticket` ON `support_ticket_messages` (`ticket_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_tickets_tenant_status` ON `support_tickets` (`tenant_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_webhook_logs_tenant_date` ON `webhook_logs` (`tenant_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_wa_msgs_chat_ts` ON `whatsapp_messages` (`tenant_id`,`chat_id`,`msg_timestamp`);