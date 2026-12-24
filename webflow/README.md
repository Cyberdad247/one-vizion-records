# One Vizion discovery cards

The Next.js site owns navigation, accounts, streaming, search, canonical URLs, installation and gameplay. Webflow can supply editorial cards. No account or payment data passes through this integration.

1. In a dedicated Webflow project create a Discovery collection with Name and Slug plus plain text Subtitle (field key subtitle) and integer Artwork (artwork).
2. Import discovery.csv once. Preserve the 12 slugs. Artwork numbers 1–24 select existing concert images. Only publish reviewed entries. Keep the collection under 100 items.
3. In the Next.js hosting environment set WEBFLOW_COLLECTION_ID and a server-only WEBFLOW_API_TOKEN with CMS read access. Never expose the token to the browser or put it in source control. Start in Preview and redeploy.
4. Verify one published subtitle on the homepage and in Keep exploring. Check an unpublished change remains hidden. The app requests live items with five-minute revalidation. Existing browser sessions may need a reload.
5. For rollback remove both environment variables and redeploy. Local cards remain available. Run node tests/webflow.mjs for offline checks.

Homepage placements use christmas-26, charts, academy and merch. Other cards appear as contextual links in Discover, Create or The label. Changing a slug falls back to local copy. The navigation labels and search directory stay local.
