import "./CriterionCard.css";
import { Button, Card } from "react-bootstrap";
import { criterionMediaURL, defaultCriterionImage, formatPoints } from "../modules/criteria";

interface Props {
  criterion_name: string;
  wells_points: number;
  image_url: string;
  like_count: number;
  onClick: () => void;
  onDelete?: () => void;
}

export const CriterionCard = ({
  criterion_name,
  wells_points,
  image_url,
  like_count,
  onClick,
  onDelete,
}: Props) => (
  <Card className="criterionCard">
    <button type="button" className="criterionCardOpen" onClick={onClick}>
      <span className="criterionCardMedia">
        <Card.Img
          className="criterionCardImage"
          variant="top"
          src={criterionMediaURL(image_url) || defaultCriterionImage}
          alt={criterion_name}
        />
        <span className="criterionCardPoints glassSurface">{formatPoints(wells_points)}</span>
      </span>
      <Card.Body as="span" className="criterionCardBody glassSurface">
        <Card.Title as="span" className="criterionCardName">{criterion_name}</Card.Title>
        <Card.Text as="span" className="criterionCardLikes">♥ {like_count}</Card.Text>
      </Card.Body>
    </button>
    {onDelete && (
      <Button className="m-2 mt-0" variant="outline-primary" size="sm" onClick={onDelete}>
        Удалить
      </Button>
    )}
  </Card>
);

export default CriterionCard;
