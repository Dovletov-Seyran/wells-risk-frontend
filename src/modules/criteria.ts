// Критерий шкалы Уэллса в том виде, в котором его отдаёт веб-сервис (GET /api/criteria)
export interface WellsCriterion {
  criterion_id: number;
  criterion_name: string;
  short_description: string;
  description_en?: string;
  criterion_group: string;
  wells_points: number;
  image_url: string;
  video_url: string;
  like_count: number;
  is_liked: number;
  is_mine: number;
  created_at: string;
  formed_at: string | null;
}

// Минимальный и максимальный вес критерия для фильтра плитки
export const MIN_WELLS_POINTS = -2;
export const MAX_WELLS_POINTS = 3;

// Вес со знаком: +1.5, -2
export const formatPoints = (points: number): string =>
  points > 0 ? `+${points}` : `${points}`;

export const defaultCriterionImage = `${import.meta.env.BASE_URL}DefaultImage.jpg`;
export const defaultCriterionVideo = `${import.meta.env.BASE_URL}DefaultVideo.mp4`;

export const criterionMediaURL = (url: string): string => {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return url;
  const { pathname, search } = new URL(url);
  return pathname.startsWith("/wells-criteria/") ? pathname + search : url;
};
