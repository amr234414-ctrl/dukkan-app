# دكان — Dukkan

A small store catalogue with orders: products with prices, a cart, a checkout that
produces a real order record, and an owner board that moves orders from new to
preparing to delivered.

Arabic first with full RTL, an English switch, mobile responsive, no backend.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Deploy

Static files, no build step. Import the folder as a Vercel project and Vercel serves
`index.html` at `/`.

## What is in it

- **Shop** with a product grid, category chips and instant search.
- **Cart** in a side drawer: quantities, subtotal, delivery fee (free over a set amount),
  total.
- **Checkout** with name, phone, address and an optional note, and validation on each field.
- **Order confirmation** with an order number (for example `DK-4H7Q`).
- **Owner board** with every order, its items, customer, address, phone and total, filters
  by status, and buttons to start preparing, mark delivered or cancel.
- **Stock** drops as orders come in, and a product that reaches zero shows as sold out.
- **Language switch** between Arabic and English, including `dir="rtl"` and mirrored layout.

## Data

Everything lives in `localStorage` under the key `dukkan.v1`: store settings, categories,
products and orders. On first load the app seeds two sample orders so the owner board is
not empty. Clearing site data resets it.

## Product photos

There are no photos in this demo. Each product shows a coloured tile with an emoji and a
small "placeholder" label, on purpose, so it is obvious where real photos go. Replace the
`emoji` field with an `<img>` in `productCard()` in `app.js` when real images exist.

## Configuration

Store name, phone, delivery fee and the free-delivery threshold are in the `store` object
at the top of `app.js`. Products and categories are in the same `DEFAULT` object.

## Limits

- Single user, single browser. No accounts, no server, no sync.
- No online payment. The order is recorded and the store calls the customer.
- No product editing screen; products are edited in `app.js`.

## Files

`index.html`, `styles.css`, `i18n.js` (Arabic and English strings), `app.js`.
