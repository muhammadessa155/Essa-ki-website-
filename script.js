// ============================================
// FASHION STORE — interactions
// ============================================
(function () {
  "use strict";

  /* ---------- Storage keys ---------- */
  const CART_KEY = "fs_cart_v1";
  const WISHLIST_KEY = "fs_wishlist_v1";

  /* ---------- State ---------- */
  let cart = loadCart();          // [{ key, name, size, price, image, qty }]
  let wishlist = loadWishlist();  // Set of product ids (data-product)

  /* ---------- Elements ---------- */
  const cartToggle        = document.getElementById("cart-toggle");
  const cartDrawer        = document.getElementById("cart-drawer");
  const cartOverlay       = document.getElementById("cart-overlay");
  const cartClose         = document.getElementById("cart-close");
  const cartItemsEl       = document.getElementById("cart-items");
  const cartFooterEl      = document.getElementById("cart-footer");
  const cartHeaderCountEl = document.getElementById("cart-header-count");
  const cartItemCountEl   = document.getElementById("cart-item-count");
  const cartSubtotalEl    = document.getElementById("cart-subtotal");
  const cartTotalEl       = document.getElementById("cart-total");
  const cartCountEl       = document.getElementById("cart-count");
  const clearCartBtn      = document.getElementById("clear-cart-btn");
  const checkoutBtn       = document.getElementById("checkout-btn");
  const continueBtn       = document.getElementById("continue-shopping-btn");
  const toastEl           = document.getElementById("toast");
  const mobileBtn         = document.getElementById("mobile-menu-btn");
  const mobileNav         = document.getElementById("mobile-nav");
  const newsletterForm    = document.getElementById("newsletter-form");
  const newsletterInput   = document.getElementById("newsletter-email");
  const newsletterMsg     = document.getElementById("newsletter-message");

  /* ============================================
     Persistence helpers
     ============================================ */
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }
  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {
      /* storage unavailable — cart still works in-memory */
    }
  }
  function loadWishlist() {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (e) {
      return new Set();
    }
  }
  function saveWishlist() {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(wishlist)));
    } catch (e) {
      /* fail silently */
    }
  }

  /* ============================================
     Size selection (per card, single-select)
     ============================================ */
  document.querySelectorAll(".size-options").forEach((group) => {
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".size-opt");
      if (!btn) return;
      group.querySelectorAll(".size-opt").forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-pressed", "true");
    });
  });

  /* ============================================
     Wishlist — persisted, restored on load
     ============================================ */
  function applyWishlistState() {
    document.querySelectorAll(".wishlist-btn").forEach((btn) => {
      const card = btn.closest("[data-product]");
      const id = card ? card.dataset.product : null;
      if (id && wishlist.has(id)) {
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.classList.remove("active");
        btn.setAttribute("aria-pressed", "false");
      }
    });
  }

  document.querySelectorAll(".wishlist-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest("[data-product]");
      const id = card ? card.dataset.product : null;
      const name = card ? card.querySelector("h3")?.textContent?.trim() : "Item";

      if (!id) return;

      if (wishlist.has(id)) {
        wishlist.delete(id);
        btn.classList.remove("active");
        btn.setAttribute("aria-pressed", "false");
        showToast(`${name} removed from wishlist`);
      } else {
        wishlist.add(id);
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        showToast(`${name} saved to wishlist`);
      }
      saveWishlist();
    });
  });

  applyWishlistState();

  /* ============================================
     Cart — add / update / remove / clear
     ============================================ */
  document.querySelectorAll(".btn-add-cart").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.name;
      const price = parseInt(btn.dataset.price, 10);
      const image = btn.dataset.image || "";
      const card = btn.closest(".product-card, .spotlight-content");
      const selectedSize = card ? card.querySelector(".size-opt.selected")?.dataset.size : null;
      const key = selectedSize ? `${name} — ${selectedSize}` : name;

      const existing = cart.find((item) => item.key === key);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ key, name, size: selectedSize || null, price, image, qty: 1 });
      }

      saveCart();
      renderCart();
      showToast(`Added ${name}${selectedSize ? " (" + selectedSize + ")" : ""} to cart`);

      btn.classList.add("added");
      const originalHTML = btn.innerHTML;
      btn.innerHTML = "Added \u2713";
      setTimeout(() => {
        btn.classList.remove("added");
        btn.innerHTML = originalHTML;
      }, 1400);
    });
  });

  function changeQty(key, delta) {
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((i) => i.key !== key);
    }
    saveCart();
    renderCart();
  }

  function removeItem(key) {
    cart = cart.filter((i) => i.key !== key);
    saveCart();
    renderCart();
  }

  function clearCart() {
    if (cart.length === 0) return;
    cart = [];
    saveCart();
    renderCart();
    showToast("Cart cleared");
  }

  /* ============================================
     Render cart
     ============================================ */
  function renderCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

    // Header badge — hidden entirely when empty
    cartCountEl.textContent = totalCount;
    cartCountEl.style.display = totalCount > 0 ? "flex" : "none";

    // Drawer header count label, e.g. "(3)"
    cartHeaderCountEl.textContent = totalCount > 0 ? `(${totalCount})` : "";

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true" focusable="false"><use href="#icon-cart"></use></svg>
          <p>Your cart is empty.<br>Go find something you like.</p>
          <button class="btn btn-outline-dark cart-empty-btn" id="cart-empty-shop-btn">Browse Collection</button>
        </div>`;
      cartFooterEl.hidden = true;
      document.getElementById("cart-empty-shop-btn")?.addEventListener("click", () => {
        closeCart();
        document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    cartFooterEl.hidden = false;

    cartItemsEl.innerHTML = cart
      .map((item) => {
        const lineTotal = item.price * item.qty;
        return `
      <div class="cart-item">
        <div class="cart-item-thumb">
          <img src="${escapeHtml(item.image)}" alt="" loading="lazy">
        </div>
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(item.name)}</div>
          ${item.size ? `<span class="cart-item-size">SIZE ${escapeHtml(item.size)}</span>` : ""}
          <div class="cart-item-price">${item.price.toLocaleString()} PKR each</div>
          <div class="cart-item-qty">
            <button class="cart-qty-btn" data-action="decrease" data-key="${escapeAttr(item.key)}" aria-label="Decrease quantity of ${escapeAttr(item.name)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><use href="#icon-minus"></use></svg>
            </button>
            <span class="cart-qty-value" aria-live="polite">${item.qty}</span>
            <button class="cart-qty-btn" data-action="increase" data-key="${escapeAttr(item.key)}" aria-label="Increase quantity of ${escapeAttr(item.name)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><use href="#icon-plus"></use></svg>
            </button>
          </div>
        </div>
        <div class="cart-item-end">
          <span class="cart-item-linetotal">${lineTotal.toLocaleString()} PKR</span>
          <button class="cart-item-remove" data-key="${escapeAttr(item.key)}" aria-label="Remove ${escapeAttr(item.name)} from cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><use href="#icon-close"></use></svg>
          </button>
        </div>
      </div>`;
      })
      .join("");

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    cartItemCountEl.textContent = totalCount;
    cartSubtotalEl.textContent = `${subtotal.toLocaleString()} PKR`;
    cartTotalEl.textContent = `${subtotal.toLocaleString()} PKR`;

    cartItemsEl.querySelectorAll(".cart-qty-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        const delta = btn.dataset.action === "increase" ? 1 : -1;
        changeQty(key, delta);
      });
    });
    cartItemsEl.querySelectorAll(".cart-item-remove").forEach((btn) => {
      btn.addEventListener("click", () => removeItem(btn.dataset.key));
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str === undefined || str === null ? "" : String(str);
    return div.innerHTML;
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, "&quot;");
  }

  /* ============================================
     Cart drawer open/close
     ============================================ */
  function openCart() {
    cartDrawer.classList.add("open");
    cartOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
    cartClose.focus({ preventScroll: true });
  }
  function closeCart() {
    cartDrawer.classList.remove("open");
    cartOverlay.classList.remove("open");
    document.body.style.overflow = "";
  }
  cartToggle.addEventListener("click", openCart);
  cartClose.addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCart();
  });

  clearCartBtn.addEventListener("click", clearCart);
  continueBtn.addEventListener("click", closeCart);

  checkoutBtn.addEventListener("click", () => {
    if (cart.length === 0) {
      showToast("Your cart is empty");
      return;
    }
    saveCart();
    window.location.href = "checkout.html";
  });

  /* ============================================
     Toast
     ============================================ */
  let toastTimer;
  function showToast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ============================================
     FAQ accordion
     ============================================ */
  document.querySelectorAll(".faq-item").forEach((item) => {
    const question = item.querySelector(".faq-question");
    question.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach((other) => {
        other.classList.remove("open");
        other.querySelector(".faq-question").setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("open");
        question.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ============================================
     Mobile nav
     ============================================ */
  mobileBtn.addEventListener("click", () => {
    const open = mobileNav.classList.toggle("open");
    mobileBtn.classList.toggle("open", open);
    mobileBtn.setAttribute("aria-expanded", String(open));
  });
  mobileNav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      mobileNav.classList.remove("open");
      mobileBtn.classList.remove("open");
      mobileBtn.setAttribute("aria-expanded", "false");
    })
  );

  /* ============================================
     Newsletter — validation + success message
     ============================================ */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setNewsletterMessage(text, type) {
    newsletterMsg.textContent = text;
    newsletterMsg.classList.remove("success", "error");
    if (type) newsletterMsg.classList.add(type);
    newsletterMsg.classList.add("show");
  }

  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = newsletterInput.value.trim();

      if (!value) {
        newsletterInput.classList.add("invalid");
        setNewsletterMessage("Please enter your email address.", "error");
        newsletterInput.focus();
        return;
      }
      if (!EMAIL_RE.test(value)) {
        newsletterInput.classList.add("invalid");
        setNewsletterMessage("That doesn't look like a valid email address.", "error");
        newsletterInput.focus();
        return;
      }

      newsletterInput.classList.remove("invalid");
      setNewsletterMessage(`You're in! Confirmation sent to ${value}.`, "success");
      newsletterForm.reset();
    });

    newsletterInput.addEventListener("input", () => {
      if (newsletterInput.classList.contains("invalid")) {
        newsletterInput.classList.remove("invalid");
        newsletterMsg.classList.remove("show");
      }
    });
  }

  /* ============================================
     Init
     ============================================ */
  renderCart();
})();
