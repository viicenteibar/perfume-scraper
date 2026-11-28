export function StoreStatusBar({ storeStatus }) {
  if (!storeStatus?.length) return null;

  return (
    <div className="status-bar">
      {storeStatus.map((st) => (
        <span
          key={st.storeId}
          className={`status-pill ${st.ok ? 'ok' : 'err'}`}
          title={st.ok ? `${st.elapsedMs} ms` : st.error}
        >
          {st.storeName}: {st.ok ? `${st.count}` : 'error'}
        </span>
      ))}
    </div>
  );
}