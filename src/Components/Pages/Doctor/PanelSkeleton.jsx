
import React from "react";
import "./PanelSkeleton.css";

const PanelDiscussionDetailSkeleton = () => {
  const Skeleton = ({ className = "" }) => (
    <div className={`pdds-shimmer ${className}`} />
  );

  return (
    <div className="pdds-page">
      {/* Header */}
      <div className="pdds-header">
        <div className="pdds-header-left">
          <Skeleton className="pdds-back" />

          <div className="pdds-header-content">
            <Skeleton className="pdds-eyebrow" />
            <Skeleton className="pdds-title" />
            <Skeleton className="pdds-subtitle" />
          </div>
        </div>

        <div className="pdds-header-actions">
          <Skeleton className="pdds-status" />
          <Skeleton className="pdds-refresh" />
        </div>
      </div>

      <div className="pdds-layout">
        {/* Left Column */}
        <div className="pdds-left">

          {/* Discussion Topic */}
          <div className="pdds-card">
            <div className="pdds-topic-header">
              <Skeleton className="pdds-avatar" />
              <div className="pdds-flex">
                <Skeleton className="pdds-line pdds-medium" />
                <Skeleton className="pdds-line pdds-small" />
              </div>
              <Skeleton className="pdds-icon" />
            </div>

            <Skeleton className="pdds-line pdds-long" />
            <Skeleton className="pdds-line pdds-full" />
            <Skeleton className="pdds-line pdds-medium" />

            <div className="pdds-divider" />
            <Skeleton className="pdds-line pdds-small" />
          </div>

          {/* Overall Outcome */}
          <div className="pdds-card">
            <div className="pdds-topic-header">
              <Skeleton className="pdds-icon" />
              <div className="pdds-flex">
                <Skeleton className="pdds-line pdds-medium" />
                <Skeleton className="pdds-line pdds-small" />
              </div>
            </div>

            <Skeleton className="pdds-outcome" />
          </div>

          {/* Discussion Records */}
          <div className="pdds-card">
            <div className="pdds-record-heading">
              <div className="pdds-flex">
                <Skeleton className="pdds-line pdds-medium" />
                <Skeleton className="pdds-line pdds-long" />
              </div>
              <Skeleton className="pdds-status" />
            </div>

            <div className="pdds-filters">
              <Skeleton className="pdds-filter" />
              <Skeleton className="pdds-filter" />
              <Skeleton className="pdds-filter" />
            </div>

            {[1, 2].map((item) => (
              <div className="pdds-record" key={item}>
                <div className="pdds-topic-header">
                  <Skeleton className="pdds-avatar" />
                  <div className="pdds-flex">
                    <Skeleton className="pdds-line pdds-medium" />
                    <Skeleton className="pdds-line pdds-small" />
                  </div>
                </div>

                <Skeleton className="pdds-line pdds-full" />
                <Skeleton className="pdds-line pdds-long" />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="pdds-right">

          {/* Your Action */}
          <div className="pdds-card">
            <div className="pdds-topic-header">
              <Skeleton className="pdds-icon" />
              <Skeleton className="pdds-line pdds-medium" />
            </div>

            <Skeleton className="pdds-line pdds-full" />
            <Skeleton className="pdds-action" />
            <Skeleton className="pdds-action" />
          </div>

          {/* Interest Records */}
          <div className="pdds-card">
            <Skeleton className="pdds-line pdds-medium" />
            <Skeleton className="pdds-search" />
            <Skeleton className="pdds-search" />

            {[1, 2, 3].map((item) => (
              <div className="pdds-interest" key={item}>
                <Skeleton className="pdds-avatar" />
                <div className="pdds-flex">
                  <Skeleton className="pdds-line pdds-medium" />
                  <Skeleton className="pdds-line pdds-small" />
                </div>
              </div>
            ))}
          </div>

          {/* Additional Information */}
          <div className="pdds-card">
            <Skeleton className="pdds-line pdds-medium" />

            {[1, 2, 3, 4, 5].map((item) => (
              <div className="pdds-info-row" key={item}>
                <Skeleton className="pdds-line pdds-small" />
                <Skeleton className="pdds-line pdds-medium" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PanelDiscussionDetailSkeleton;
