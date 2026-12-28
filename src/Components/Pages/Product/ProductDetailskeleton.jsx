
import React from "react";
import "./ProductDetailskeleton.css";

const Skeleton = ({ className = "" }) => (
  <div className={`pdx-skeleton ${className}`} />
);

export default function ProductDetailskeleton() {
  return (
    <div className="pdx-root pdx-skeleton-page">

      {/* Back button */}
      <Skeleton className="sk-back" />

      {/* Product heading */}
      <div className="sk-heading">
        <Skeleton className="sk-title" />
        <div className="sk-meta">
          <Skeleton className="sk-meta-item" />
          <Skeleton className="sk-meta-item" />
          <Skeleton className="sk-meta-item" />
        </div>
      </div>

      <div className="pdx-pd-layout">

        {/* Main content */}
        <div className="pdx-pd-main">

          {/* Product details */}
          <section className="pdx-pd-card sk-card">
            <div className="pdx-pd-card-head">
              <Skeleton className="sk-section-title" />
            </div>

            <div className="pdx-pd-card-body">
              <div className="sk-product-layout">
                <Skeleton className="sk-product-image" />

                <div className="sk-product-info">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="sk-info-field">
                      <Skeleton className="sk-label" />
                      <Skeleton className="sk-value" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="sk-description">
                <Skeleton className="sk-label" />
                <Skeleton className="sk-description-line" />
                <Skeleton className="sk-description-line" />
                <Skeleton className="sk-description-line short" />
              </div>
            </div>
          </section>

        
          <section className="pdx-pd-card sk-card">
            <div className="pdx-pd-card-head">
              <Skeleton className="sk-section-title" />
            </div>

            <div className="sk-toolbar">
              <Skeleton className="sk-search" />
              <Skeleton className="sk-filter" />
            </div>

            <div className="sk-table">
              <div className="sk-table-header">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="sk-table-cell" />
                ))}
              </div>

              {Array.from({ length: 4 }).map((_, i) => (
                <div className="sk-table-row" key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <Skeleton key={j} className="sk-table-cell" />
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* Selected variant */}
          <section className="pdx-pd-card sk-card">
            <div className="pdx-pd-card-head">
              <Skeleton className="sk-section-title" />
            </div>

            <div className="pdx-pd-card-body">
              <div className="sk-stats">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div className="sk-stat" key={i}>
                    <Skeleton className="sk-label" />
                    <Skeleton className="sk-value" />
                  </div>
                ))}
              </div>

              <div className="sk-product-info sk-variant-info">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="sk-info-field">
                    <Skeleton className="sk-label" />
                    <Skeleton className="sk-value" />
                  </div>
                ))}
              </div>
            </div>
          </section>

        </div>

        {/* Right sidebar */}
        <aside className="pdx-pd-rail">

          {/* Review decision */}
          <section className="pdx-pd-card sk-card">
            <div className="pdx-pd-card-head">
              <Skeleton className="sk-section-title" />
            </div>

            <div className="pdx-pd-card-body">
              {Array.from({ length: 5 }).map((_, i) => (
                <div className="sk-check-row" key={i}>
                  <Skeleton className="sk-check-circle" />
                  <div className="sk-check-content">
                    <Skeleton className="sk-value" />
                    <Skeleton className="sk-label" />
                  </div>
                </div>
              ))}

              <Skeleton className="sk-action-button" />
              <Skeleton className="sk-action-button" />
              <Skeleton className="sk-action-button" />
            </div>
          </section>

          {/* Vendor */}
          <section className="pdx-pd-card sk-card">
            <div className="pdx-pd-card-head">
              <Skeleton className="sk-section-title" />
            </div>

            <div className="pdx-pd-card-body">
              {Array.from({ length: 4 }).map((_, i) => (
                <div className="sk-vendor-row" key={i}>
                  <Skeleton className="sk-label" />
                  <Skeleton className="sk-value" />
                </div>
              ))}
            </div>
          </section>

        </aside>
      </div>
    </div>
  );
}
