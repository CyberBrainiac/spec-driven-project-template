import { useQuery, type QueryFunction } from "@tanstack/react-query";

// Helpers for the unit tests of React Query (shared data of openspec change 261201-1415).

/** The test component of the delta: it shows the data, `Loading`, or the message of the error. */
export function TestComponent({
  queryFn,
}: {
  queryFn: QueryFunction<unknown, string[]>;
}) {
  const { data, error, isPending } = useQuery({
    queryKey: ["vacancies"],
    queryFn,
  });
  if (isPending) return <p>Loading</p>;
  if (error) return <p>{error.message}</p>;
  return <p>{String(data)}</p>;
}
