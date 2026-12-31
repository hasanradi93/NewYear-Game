import { countingAllowed, setCounting } from '@shared/analytics/identity';

const choice = document.querySelector<HTMLInputElement>('#counting');
const answer = document.querySelector('#answer');

if (choice && answer) {
  choice.checked = countingAllowed();
  choice.addEventListener('change', () => {
    setCounting(choice.checked);
    answer.textContent = choice.checked ? 'Thank you. Your visits are counted, without your name.' : 'Done. Your visits are no longer counted.';
  });
}
