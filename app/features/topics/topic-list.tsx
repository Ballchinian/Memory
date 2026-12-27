import { Link } from "react-router";
import { RuledList } from "~/components/ruled-list";

type Topic = { id: string; name: string };

export function TopicList({ topics }: { topics: Topic[] }) {
  if (topics.length === 0) return <p>You have no topics yet.</p>;
  return (
    <RuledList>
      {topics.map(({ id, name }) => (
        <li key={id}>
          <Link to={`/topics/${id}`}>{name}</Link>
        </li>
      ))}
    </RuledList>
  );
}
