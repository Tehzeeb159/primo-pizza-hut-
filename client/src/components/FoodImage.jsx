// Food photo from client/public/food/<key>.jpg. Renders nothing when the item has no photo.
export default function FoodImage({ image, className = 'food-img' }) {
  if (!image) return null;
  return <img className={className} src={`/food/${image}.jpg`} alt="" loading="lazy" draggable="false" />;
}

export const PHOTO_CREDITS_URL = '/food/CREDITS.txt';
