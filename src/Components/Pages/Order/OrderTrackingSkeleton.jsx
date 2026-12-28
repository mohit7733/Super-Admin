
import React from "react";
import "./OrderTrackingSkeleton.css";

const OrderTrackingSkeleton = () => {
  return (
    <div className="ots-page">

      {/* Header */}
      <div className="ots-header">
        <div>
          <div className="ots-shimmer ots-title" />
          <div className="ots-header-meta">
            <div className="ots-shimmer ots-badge" />
            <div className="ots-shimmer ots-meta" />
            <div className="ots-shimmer ots-meta" />
          </div>
        </div>

        <div className="ots-total">
          <div className="ots-shimmer ots-small" />
          <div className="ots-shimmer ots-price" />
          <div className="ots-shimmer ots-small" />
        </div>
      </div>

      {/* Summary Tiles */}
      <div className="ots-tiles">
        {[1, 2, 3, 4].map((item) => (
          <div className="ots-tile" key={item}>
            <div className="ots-shimmer ots-icon" />
            <div className="ots-tile-content">
              <div className="ots-shimmer ots-small" />
              <div className="ots-shimmer ots-value" />
              <div className="ots-shimmer ots-small" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="ots-main-grid">

        {/* Left Column */}
        <div className="ots-column">

          {/* Order Items */}
          <div className="ots-card">
            <div className="ots-shimmer ots-heading" />

            {[1, 2, 3].map((item) => (
              <div className="ots-product" key={item}>
                <div className="ots-shimmer ots-product-image" />
                <div className="ots-product-info">
                  <div className="ots-shimmer ots-product-name" />
                  <div className="ots-shimmer ots-product-meta" />
                  <div className="ots-shimmer ots-product-meta" />
                </div>
                <div className="ots-shimmer ots-product-price" />
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="ots-card">
            <div className="ots-shimmer ots-heading" />

            {Array.from({ length: 9 }).map((_, index) => (
              <div className="ots-row" key={index}>
                <div className="ots-shimmer ots-row-label" />
                <div className="ots-shimmer ots-row-value" />
              </div>
            ))}
          </div>

          {/* Payment */}
          <div className="ots-card">
            <div className="ots-shimmer ots-heading" />

            {Array.from({ length: 5 }).map((_, index) => (
              <div className="ots-row" key={index}>
                <div className="ots-shimmer ots-row-label" />
                <div className="ots-shimmer ots-row-value" />
              </div>
            ))}
          </div>
        </div>

        {/* Middle Column - Timeline */}
        <div className="ots-column">
          <div className="ots-card">
            <div className="ots-shimmer ots-heading" />

            {[1, 2, 3, 4, 5].map((item) => (
              <div className="ots-timeline" key={item}>
                <div className="ots-shimmer ots-dot" />
                <div className="ots-timeline-info">
                  <div className="ots-shimmer ots-timeline-title" />
                  <div className="ots-shimmer ots-timeline-time" />
                  <div className="ots-shimmer ots-timeline-desc" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="ots-column">

          {["Address", "Shipping", "Customer", "Channel Sync"].map(
            (section) => (
              <div className="ots-card" key={section}>
                <div className="ots-shimmer ots-heading" />

                {section === "Address" && (
                  <>
                    <div className="ots-shimmer ots-address-line" />
                    <div className="ots-shimmer ots-address-line short" />
                  </>
                )}

                {Array.from({
                  length: section === "Address" ? 4 : 3,
                }).map((_, index) => (
                  <div className="ots-row" key={index}>
                    <div className="ots-shimmer ots-row-label" />
                    <div className="ots-shimmer ots-row-value" />
                  </div>
                ))}
              </div>
            )
          )}

        </div>
      </div>
    </div>
  );
};

export default OrderTrackingSkeleton;
