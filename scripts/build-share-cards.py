"""Cut the link-preview cards out of photographs the shop already has.

When someone pastes a maxandlizzy.com link into WhatsApp, Facebook, Telegram
or iMessage, the app fetches the page and looks for an `og:image`. That image
is what it shows in the little card. Without one — or with one that 404s —
the link arrives as bare blue text and gets ignored.

The cards have to be their own files rather than the originals, because the
originals are the wrong shape. A preview card is shown at roughly 1.91:1
(1200x630 is the size every platform documents). The carousel photograph is
3:1, so an app would letterbox or crop it to taste, and the shop photograph
is 1.5:1, which gets the top and bottom cut off. Cropping deliberately means
the rocking horse and the shop sign survive rather than whichever band of the
picture the platform happened to keep.

They are also kept under ~200KB. WhatsApp in particular gives up on large
images and falls back to no picture at all.

Run:  python3 scripts/build-share-cards.py
"""

from PIL import Image

# What every platform documents for a large link card.
CARD = (1200, 630)
RATIO = CARD[0] / CARD[1]

# The site's own cream, lightened a shade in the middle and deepened at the
# corners, so the card reads as paper rather than a flat fill. Both are inside
# the palette in app/globals.css: cream #f7f2e6 and beige #eee0c7.
CARD_CENTRE = (253, 248, 236)
CARD_EDGE = (240, 230, 210)


def card(src_path, out_path, anchor_x=0.5, anchor_y=0.5, quality=86):
    """Crop the widest 1.91:1 window that fits, then resize to the card size.

    anchor_x / anchor_y choose which part survives when the source is the
    wrong shape: 0 keeps the left or top edge, 1 the right or bottom, 0.5
    centres. They are the whole point of doing this by hand.
    """
    im = Image.open(src_path).convert("RGB")
    w, h = im.size

    if w / h > RATIO:
        # Too wide: full height, take a window of the width.
        cw, ch = round(h * RATIO), h
    else:
        # Too tall: full width, take a band of the height.
        cw, ch = w, round(w / RATIO)

    x = round((w - cw) * anchor_x)
    y = round((h - ch) * anchor_y)

    out = im.crop((x, y, x + cw, y + ch)).resize(CARD, Image.LANCZOS)
    out.save(out_path, "JPEG", quality=quality, optimize=True, progressive=True)
    return out_path


def logo_card(src_path, out_path, height_fraction=0.66, quality=92):
    """Set the logo on the shop's own cream, centred, at card size.

    Centred rather than ranged left on purpose. A card is laid out at 1.91:1,
    but several apps crop it square for a reply, a list row or a small
    preview, and whatever sits near the vertical edges is the first thing
    they take. A centred mark survives that crop; a corner logo does not.

    height_fraction is of the card height, and 0.66 is not a round number
    chosen for looks: it is the largest the logo can be and still fit inside
    the 630x630 square those apps cut out of the middle. At 0.76, which looks
    better on the wide card, the square crop eats the M of Max and the y of
    Lizzy.
    """
    mark = Image.open(src_path).convert("RGBA")

    # A soft radial, stretched to the card, mixing the two creams. PIL's
    # radial gradient is black in the middle and white at the rim, so the
    # mask picks the edge colour exactly where the card should darken.
    mask = Image.radial_gradient("L").resize(CARD, Image.LANCZOS)
    bg = Image.composite(Image.new("RGB", CARD, CARD_EDGE), Image.new("RGB", CARD, CARD_CENTRE), mask)

    h = round(CARD[1] * height_fraction)
    w = round(mark.width * h / mark.height)
    mark = mark.resize((w, h), Image.LANCZOS)

    # The logo is top-heavy: the toys occupy the upper half and "TOYS" trails
    # off the bottom. Sitting it on the true centre leaves it looking as
    # though it has slipped down the card, so it rides a touch high.
    bg.paste(mark, ((CARD[0] - w) // 2, round((CARD[1] - h) * 0.45)), mark)
    bg.save(out_path, "JPEG", quality=quality, optimize=True, progressive=True)
    return out_path


if __name__ == "__main__":
    # The season's card. anchor_x=1 keeps the right-hand side: the presents,
    # the rocking horse and the tree. The left third of that photograph is
    # empty cream, there to hold the carousel's headline, and a centred crop
    # would hand half the card to blank paper.
    card(
        "public/images/promotions/christmas-collection-v1.jpg",
        "public/images/share/christmas-v1.jpg",
        anchor_x=1.0,
    )

    # The card for everything else: the logo itself, so a link to any page
    # arrives as the shop's own mark rather than a photograph a reader has to
    # decode at thumbnail size. A photograph of the shop wall was tried first
    # and the sign on it was legible, but only on a wide card — cropped square
    # by a chat app, or shrunk to a list row, it became a dark blur with
    # balloons in it.
    logo_card(
        "public/images/logo.png",
        "public/images/share/default-v1.jpg",
    )

    print("wrote public/images/share/christmas-v1.jpg and default-v1.jpg")
