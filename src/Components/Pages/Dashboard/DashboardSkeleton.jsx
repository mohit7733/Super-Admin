import React from "react";

const Sk = ({ w = "100%", h = 14, r = 6 }) => (
  <div className="sk" style={{ width: w, height: h, borderRadius: r }} />
);

const PanelSkeleton = ({ children }) => (
  <div className="panel sk-panel">
    <Sk w="50%" h={18} />
    {children}
  </div>
);

const DashboardSkeleton = () => (
  <div className="page-header" aria-busy="true" aria-label="Loading dashboard">
    {/* Heading */}
    <div className="page-heading">
      <div>
        <Sk w={180} h={30} />
        <div style={{ marginTop: 10 }}>
          <Sk w={220} />
        </div>
      </div>
      <Sk w={130} h={50} r={10} />
    </div>

    {/* 6 metric cards */}
    <div className="metric-grid">
      {Array.from({ length: 6 }).map((_, i) => (
        <div className="panel sk-panel" key={i}>
          <Sk w={54} h={54} r={10} />
          <Sk w="70%" />
          <Sk w="50%" h={30} />
          <Sk w="80%" />
          <Sk h={60} />
        </div>
      ))}
    </div>

    {/* Revenue, Orders, Recent Orders */}
    <div className="main-grid">
      <PanelSkeleton>
        <Sk h={260} />
      </PanelSkeleton>

      <PanelSkeleton>
        <div style={{ alignSelf: "center" }}>
          <Sk w={200} h={200} r="50%" />
        </div>
      </PanelSkeleton>

      <PanelSkeleton>
        {Array.from({ length: 5 }).map((_, i) => (
          <Sk key={i} h={36} />
        ))}
      </PanelSkeleton>
    </div>

    {/* Bottom sections */}
    <div className="bottom-grid">
      {Array.from({ length: 5 }).map((_, i) => (
        <PanelSkeleton key={i}>
          {Array.from({ length: 5 }).map((_, j) => (
            <Sk key={j} h={34} />
          ))}
        </PanelSkeleton>
      ))}
    </div>
  </div>
);

export default DashboardSkeleton;