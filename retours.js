const form = document.getElementById('feedback');
const comment = document.getElementById('commentaire');
const status = document.getElementById('feedback-state');

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!comment.value.trim()) {
    status.textContent = 'Ajoutez votre remarque avant de la copier.';
    comment.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(comment.value.trim());
    status.textContent = 'Retour copié.';
  } catch {
    comment.select();
    status.textContent = 'Texte sélectionné. Vous pouvez maintenant le copier.';
  }
});
