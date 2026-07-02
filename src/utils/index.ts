/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Capitalizes individual words within any parsed text segment.
 */
export function titleCase(val: string): string {
  if (!val) return '';
  return val
    .replace(/-/g, ' ')
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Standard monetary text compiler helper.
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

/**
 * Extracts initials from names to draw mock system initial profiles.
 */
export function getInitials(name: string): string {
  if (!name) return 'UN';
  return name
    .split(' ')
    .filter(Boolean)
    .map((seg) => seg[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
