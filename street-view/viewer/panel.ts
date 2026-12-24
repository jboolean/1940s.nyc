import type { SceneBuilding } from '../src/scene.ts';
import { nameOf, type Spot } from './markers.ts';

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = '',
  className = ''
) => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
};

const percent = (share: number) => `${Math.round(share * 100)}%`;

const surfaceFacts = ({ fronts, house }: SceneBuilding) =>
  fronts
    .filter(({ id }) => house?.fronts.includes(id))
    .map(({ street }) => {
      const { photos, drawn } = house!.facts;
      const from =
        photos.length === 1 ? 'a tax photo' : `${photos.length} tax photos`;
      return {
        label: `Front on ${street}`,
        value: `modelled from ${from}, ${percent(drawn)} drawn where none shows it`,
        basis: 'the photo is laid over the shape of the building',
      };
    });

const closeButton = (panel: HTMLElement) => {
  const close = element('button', 'Close', 'close');
  close.addEventListener('click', () => {
    panel.hidden = true;
  });
  return close;
};

const show = (panel: HTMLElement) => {
  panel.hidden = false;
  panel.scrollTop = 0;
};

export const showSpot = (panel: HTMLElement, spot: Spot) => {
  const { type, what, basis, photo, isDrawn } = spot;
  panel.replaceChildren(
    closeButton(panel),
    element(
      'h2',
      nameOf(type).replace(/^./, (letter) => letter.toUpperCase())
    ),
    element('p', what),
    element(
      'p',
      basis === 'photo'
        ? 'Seen in a photo.'
        : 'Assumed: put here without a photo of it.'
    ),
    element(
      'p',
      isDrawn ? 'The street shows it.' : 'Not drawn yet: waiting for a model.',
      'basis'
    )
  );
  if (photo) {
    const image = element('img');
    image.src = `${import.meta.env.BASE_URL}photos/720/${photo}.jpg`;
    image.alt = `Tax photo that shows the ${nameOf(type)}`;
    panel.append(image);
  }
  show(panel);
};

export const showPanel = (panel: HTMLElement, building: SceneBuilding) => {
  const close = closeButton(panel);
  const lots = building.lots.length > 1 ? 'Lots' : 'Lot';
  panel.replaceChildren(
    close,
    element('h2', building.address ?? 'Address unknown'),
    element('p', `${lots} ${building.lots.join(', ')}`)
  );
  if (building.photo) {
    const image = element('img');
    image.src = `${import.meta.env.BASE_URL}photos/720/${building.photo}.jpg`;
    image.alt = `Tax photo of ${building.address ?? 'this building'}`;
    panel.append(image);
  } else {
    panel.append(element('p', 'No photo survives. This building is invented.'));
  }
  const list = element('dl');
  const color = {
    label: 'Color',
    value: 'The photo is black and white, so no color is recorded.',
    basis: building.colorBasis,
  };
  for (const { label, value, basis } of [
    ...surfaceFacts(building),
    ...building.facts,
    color,
  ]) {
    list.append(
      element('dt', label),
      element('dd', value),
      element('dd', basis, 'basis')
    );
  }
  panel.append(list);
  show(panel);
};
