// Switches the confusion matrix between raw drive counts and
// "% of actual" (each row as a share of what really happened, so the
// diagonal reads as recall).
const viewButtons = document.querySelectorAll('[data-view]');
const matrixCells = document.querySelectorAll('#confusion-matrix td');

viewButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    const view = button.dataset.view;

    // Update which button shows as selected.
    viewButtons.forEach(function (other) {
      other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
    });

    // Swap every cell to the chosen number.
    matrixCells.forEach(function (cell) {
      cell.textContent = view === 'pct' ? cell.dataset.pct : cell.dataset.count;
    });
  });
});
