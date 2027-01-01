// the drawn marks a Pustaka field can carry (content/taxonomy.yaml `icon`); drawn in components/FieldIcon.astro
export const fieldIcons = ['pi', 'pendulum', 'triangle', 'area', 'projectile'] as const;
export type FieldIconName = (typeof fieldIcons)[number];
