# Tulips storefront UI audit

The goal is to make the existing storefront easier to use from browsing through checkout. This first pass reviews the customer-facing static HTML served by the project. The findings come from source inspection. The local preview was unavailable for a full desktop and mobile walkthrough.

## Findings

| Priority | What shoppers encounter | Where it starts |
| --- | --- | --- |
| High | A fresh or emptied bag gains two sample shirts when the shopper visits Home, Shop, or a product page. Clearing saved shirts can also bring demo favorites back. | [Home](../index.html#L4382), [Shop](../shop.html#L1674), [Product](../product.html#L1883) |
| High | A product page can show one shirt while Add to Bag adds Lido Stripe. The mobile bar can also show Lido's name and price while another shirt is open. | [Add to Bag](../product.html#L1972), [Product initialization](../product.html#L2620), [Mobile bar](../product.html#L2745) |
| High | Clicking a Shop photo can fail while the title still opens the product. After Quick Add, a bag link can point to Sunday Stripe because the item carries no product slug. | [Shop card](../shop.html#L1813), [Quick Add](../shop.html#L1928), [Bag link](../cart.html#L1802) |
| High | Checkout can show two selected payment options. The default delivery option says Rs. 150 while the summary starts at Rs. 80. A free-delivery promo can appear in the summary and be omitted from the saved order. | [Delivery and payment](../checkout.html#L1011), [Summary totals](../checkout.html#L1117), [Saved totals](../checkout.html#L1187) |
| Medium | Quick Add depends on hover. Its hidden size buttons can still receive keyboard focus, and six size buttons have little room in a narrow two-column grid. Closed drawers can also receive focus. | [Quick Add styles](../shop.html#L335), [Touch sizes](../shop.html#L855), [Drawer styles](../shop.html#L560) |
| Medium | Search is hidden at mobile widths and absent from the Shop menu. New In and sleeve links open the unfiltered catalog. Home’s Find My Size link points to a missing section, as do several footer support links. | [Mobile navigation](../shop.html#L1051), [Catalog filters](../shop.html#L1658), [Size link](../index.html#L3270), [Footer links](../index.html#L3884) |

## Proposed first pass

1. **Fix product selection and bag state.** Use the selected product across the photo link, product page, mobile buy bar, Quick Add, and bag. Verify that a fresh bag stays empty, clearing it persists after navigation, and adding a shirt other than Lido preserves its name, size, price, and link.
2. **Make checkout totals and selection consistent.** Use one payment selection and one calculation for the displayed and saved totals. Verify standard delivery, a qualifying free-delivery order, and a free-delivery promo on a low-value order. Check that only one payment option can be selected by mouse or keyboard.
3. **Fix mobile and keyboard shopping controls.** Make Search and Quick Add reachable by touch and keyboard. Connect the category, sizing, and help links to their destinations. Verify the shopping flow on a narrow phone and desktop, including drawer focus, size button fit, and the mobile buy bar.

## Open question

Should the first implementation pass focus on the shopping flow, or should it also include a visual polish pass on the homepage and catalog?
