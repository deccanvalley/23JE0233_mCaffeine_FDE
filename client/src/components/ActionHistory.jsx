
export default function ActionHistory({ history }) {

  return (
    <div className="card p-3 mt-4">

      <h5>Action history</h5>

      {history.length === 0 && (
        <p className="text-muted">
          No actions recorded yet.
        </p>
      )}

      <div className="list-group list-group-flush">

        {history.map(entry => (

          <div
            className="list-group-item px-0"
            key={entry.id}
          >

            <strong>{entry.action}</strong>

            <span className="text-muted ms-2">
              by {entry.actor_name}
            </span>

            <div className="small text-secondary">
              {new Date(entry.created_at)
                .toLocaleString("en-IN")}
            </div>

            <div className="small">
              {entry.previous_status}
              {" → "}
              {entry.new_status}
            </div>

            {entry.remark && (
              <p className="mt-2 mb-0">
                Reason: {entry.remark}
              </p>
            )}

          </div>

        ))}

      </div>
    </div>
  );
}
