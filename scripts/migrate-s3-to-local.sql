-- Migration script to update S3 URLs to local paths in the database
-- This converts AWS S3 bucket URLs to local /uploads/ paths

-- 1. Update product images
UPDATE product 
SET product_image = REPLACE(product_image, 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/', '/uploads/')
WHERE product_image LIKE 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/%';

-- 2. Update product_images table
UPDATE product_images 
SET image_url = REPLACE(image_url, 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/', '/uploads/')
WHERE image_url LIKE 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/%';

-- 3. Update category images (if any)
UPDATE category 
SET image = REPLACE(image, 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/', '/uploads/')
WHERE image LIKE 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/%';

-- 4. Update blog images
UPDATE blog 
SET image_url = REPLACE(image_url, 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/', '/uploads/')
WHERE image_url LIKE 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/%';

-- 5. Update invoices in orders table
UPDATE orders 
SET invoice_url = REPLACE(invoice_url, 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/', '/uploads/')
WHERE invoice_url LIKE 'https://caterwise-uploads-unique-id.s3.ap-southeast-2.amazonaws.com/%';

-- 6. Update customer documents if applicable
-- UPDATE customer_documents SET doc_url = REPLACE(doc_url, ...)

-- 7. Update any other tables that might store S3 URLs
-- Replace 'stn_assets' with 'caterwise_assets' if you prefer new folder structure
-- UPDATE product_images SET image_url = REPLACE(image_url, '/uploads/stn_assets/', '/uploads/caterwise_assets/');
