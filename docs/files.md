# Pictures, videos and PDFs on Cloudflare R2

New uploads go to Cloudflare once the four keys below are set. Until then they go to Supabase, as before.

- **Pictures** open for anyone, through the site's own address.
- **Videos and PDFs** are private. The site checks that the person may see the lesson or replay, then gives them a link that works for six hours.

You do not need to move the meduni.co.uk domain to Cloudflare, so email and GoDaddy are not touched.

## 1. Account

1. Create an account at https://dash.cloudflare.com with a work email the client controls. Turn on two-factor sign-in.
2. Go to **Storage & databases, R2, Overview** and finish the checkout to turn R2 on.

## 2. Bucket

1. Choose **Create bucket** and name it `meduni-files`.
2. Under **Location**, choose **Specify jurisdiction**, then **European Union**. Replays can show learners' names and faces, so this keeps them in the EU. It cannot be changed later.
3. Leave public access off.

## 3. Let the site upload to it

Open the bucket, then **Settings, CORS Policy, Add CORS policy, JSON**. Paste this and save:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://www.meduni.co.uk"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

Add any other address you use the admin from, such as a test site. No slash on the end.

## 4. Keys

1. On the R2 Overview page, under **Account Details**, choose **Manage** next to **API Tokens**.
2. Choose **Create Account API token**.
3. Permission: **Object Read & Write**. Limit it to the `meduni-files` bucket only.
4. Copy the Access Key ID and the Secret Access Key. The secret is only shown once.

Put these in `.env.local`, and on the live server:

```
R2_ENDPOINT=https://YOUR_ACCOUNT_ID.eu.r2.cloudflarestorage.com
R2_BUCKET=meduni-files
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
```

An EU bucket needs `.eu.` in the endpoint. Leave it out for a bucket without a jurisdiction. Never put the keys in Git, a message or a screenshot.

## 5. Test

Restart the site. In admin, open **Settings, File storage** and choose **Test the connection**. If something is wrong, it says which part.

## 6. Move the files you already have

1. Put this version live, with the same keys on the live server. An older version cannot show moved files.
2. In **Settings, File storage**, choose **Move files from Supabase** and keep the page open.
3. Check a few lessons. The old copies stay in Supabase until you delete them there.

Links to YouTube, Vimeo and other sites are left alone.

## Limits

Pictures 10 MB, PDFs 100 MB, videos 5 GB. Videos are MP4 or WebM and play as they were uploaded, so export them at 1080p or lower.
