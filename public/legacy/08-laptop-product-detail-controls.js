/* SHIDA legacy runtime: shida-laptop-product-detail-controls (original line 6683). */
(function () {
  function closeProductDetailsOnEscape(event) {
    if (event.key !== 'Escape') return;
    const modal = document.getElementById('product-detail-modal');
    if (modal && !modal.classList.contains('hidden') &&
        typeof window.closeProductDetailModal === 'function') {
      window.closeProductDetailModal();
    }
  }
  document.addEventListener('keydown', closeProductDetailsOnEscape);
  document.addEventListener('click', function (event) {
    const modal = document.getElementById('product-detail-modal');
    if (modal && event.target === modal &&
        !modal.classList.contains('hidden') &&
        typeof window.closeProductDetailModal === 'function') {
      window.closeProductDetailModal();
    }
  });
})();
