import { el } from '@shared/utilities/dom';

interface Look {
  kind?: 'plain' | 'strong' | 'danger';
  disabled?: boolean;
  pressed?: boolean;
}

export function button(label: string, onPress: () => void, { kind = 'plain', disabled = false, pressed }: Look = {}): HTMLButtonElement {
  return el('button', { type: 'button', class: `action action--${kind}`, disabled, 'aria-pressed': pressed === undefined ? undefined : String(pressed), onclick: onPress }, label);
}
