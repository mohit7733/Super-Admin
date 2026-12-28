
import React from "react";
import { useNavigate } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import "./CategoryRelated.css";

const Categoryrelated = ({
  isOpen,
  onClose,
  loading,
  relatedData,
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const selection = relatedData?.selection || {};
  const related = relatedData?.related || {};

  // Identify selected relationship dynamically
  const activeSelection = Object.entries(selection).find(
    ([key, value]) => value !== null && value !== undefined
  );

  const selectedType = activeSelection?.[0] || null;
  const selectedDetails = activeSelection?.[1] || null;

  // Section configuration
  const sectionConfig = {
    service_category: {
      title: "Service Category",
      sections: [
        {
          key: "product_categories",
          title: "Product Categories",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "product_subcategories",
          title: "Subcategories",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "brands",
          title: "Related Brands",
          type: "brand",
          image: "logo",
        },
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },

    health_category: {
      title: "Health Category",
      sections: [
        {
          key: "health_diseases",
          title: "Related Health Diseases",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "product_categories",
          title: "Product Categories",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "product_subcategories",
          title: "Product Subcategories",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "brands",
          title: "Related Brands",
          type: "brand",
          image: "logo",
        },
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },

    health_disease: {
      title: "Health Disease",
      sections: [
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },

    yoga_category: {
      title: "Yoga Category",
      sections: [
        {
          key: "yoga",
          title: "Related Yoga",
          type: "list",
          image: "image_url",
        },
      ],
    },

    package_category: {
      title: "Package Category",
      sections: [
        {
          key: "packages",
          title: "Related Packages",
          type: "product",
          image: "image_url",
        },
      ],
    },

    product_category: {
      title: "Product Category",
      sections: [
        {
          key: "product_subcategories",
          title: "Subcategories",
          type: "list",
          image: "image_url",
          subtitle: "code",
        },
        {
          key: "brands",
          title: "Related Brands",
          type: "brand",
          image: "logo",
        },
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },

    product_subcategory: {
      title: "Product Subcategory",
      sections: [
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },

    brand: {
      title: "Brand",
      sections: [
        {
          key: "products",
          title: "Related Products",
          type: "product",
          image: "image_url",
        },
      ],
    },
  };

  const config = sectionConfig[selectedType] || {
    title: "Related Details",
    sections: [],
  };

  // Get valid items
  const getValidItems = (key) => {
    const items = related?.[key];

    return Array.isArray(items) && items.length > 0
      ? items
      : [];
  };

  // Get image
  const getImage = (item, field) => {
    return item?.[field] || null;
  };

  // Navigate to product subcategory
  const handleSubcategoryClick = (item) => {
    onClose();

    navigate("/main/subcategory", {
      state: {
        subcategoryId: item?.id,
        subcategoryName: item?.name,
      },
    });
  };

  // Navigate to brand page
  const handleBrandClick = (item) => {
    if (!item?.id) {
      console.error("Brand ID not found:", item);
      return;
    }

    onClose();

    navigate("/product/brandname", {
      state: {
        brandId: item.id,
        brandName: item.name,
      },
    });
  };

  // Navigate to product detail
  const handleProductClick = (item) => {
    if (!item?.id) {
      console.error("Product ID not found:", item);
      return;
    }

    onClose();
    navigate(`/Productdetail/${item.id}`);
  };

  // Navigate to categories
  const handleCategoryNavigation = (item, section) => {
    if (section.key === "health_diseases") {
      onClose();
      navigate("/disease");
      return;
    }

    if (
      section.key === "product_categories" &&
      selectedType === "health_category"
    ) {
      onClose();
      navigate("/category/healthcategory");
      return;
    }

    if (section.key === "product_categories") {
      onClose();
      navigate("/productcategory");
    }
  };

  // Render related items
  const renderItem = (item, section) => {
    const image = getImage(item, section.image);

    const isSubcategory =
      section.key === "product_subcategories";

    const isProduct = section.type === "product";

    const isBrand = section.type === "brand";

    const isHealthNavigation =
      section.key === "health_diseases" ||
      (section.key === "product_categories" &&
        selectedType === "health_category");

    const isProductCategory =
      section.key === "product_categories" &&
      selectedType !== "health_category";

    const itemContent = (
      <>
        <div className="rcd-item-image">
          {image ? (
            <img
              src={image}
              alt={item.name || item.title || "Related item"}
            />
          ) : (
            <span>📁</span>
          )}
        </div>

        <div className="rcd-item-info">
          <strong>
            {item.name || item.title || "N/A"}
          </strong>

          {section.subtitle && item[section.subtitle] && (
            <span>{item[section.subtitle]}</span>
          )}

          {isProduct && (
            <>
              <span>
                Category: {item.product_category_name || "N/A"}
              </span>

              <span>
                Subcategory: {item.product_subcategory_name || "N/A"}
              </span>

              <span>
                Brand: {item.brand_name || "N/A"}
              </span>

              <span>
                Status: {item.is_active ? "Active" : "Inactive"}
              </span>

              <span>
                Variants: {item.variants?.length || 0}
              </span>

              {item.variants?.map((variant) => (
                <div
                  className="rcd-variant"
                  key={variant.id}
                >
                  <span>{variant.title}</span>

                  {variant.is_default && (
                    <small>Default</small>
                  )}
                </div>
              ))}
            </>
          )}

          {section.key === "health_diseases" && (
            <span>
              Alternate Name: {item.alternate_name || "N/A"}
            </span>
          )}
        </div>

        {item.is_active !== undefined && (
          <span
            className={`rcd-status ${
              item.is_active ? "active" : "inactive"
            }`}
          >
            {item.is_active ? "Active" : "Inactive"}
          </span>
        )}
      </>
    );

    // Brand navigation
    if (isBrand) {
      return (
        <button
          type="button"
          className="rcd-item rcd-clickable"
          key={item.id}
          onClick={() => handleBrandClick(item)}
          title="View Brand Details"
        >
          {itemContent}
        </button>
      );
    }

    // Product subcategory navigation
    if (isSubcategory) {
      return (
        <button
          type="button"
          className="rcd-item rcd-clickable"
          key={item.id}
          onClick={() => handleSubcategoryClick(item)}
          title="View Product Subcategories"
        >
          {itemContent}
        </button>
      );
    }

    // Health disease / category navigation
    if (isHealthNavigation || isProductCategory) {
      return (
        <button
          type="button"
          className="rcd-item rcd-clickable"
          key={item.id}
          onClick={() =>
            handleCategoryNavigation(item, section)
          }
          title={`View ${section.title}`}
        >
          {itemContent}
        </button>
      );
    }

    // Product navigation
    if (isProduct) {
      return (
        <div
          className="rcd-item rcd-clickable"
          key={item.id}
          onClick={() => handleProductClick(item)}
          title="View Product Details"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleProductClick(item);
            }
          }}
        >
          {itemContent}
        </div>
      );
    }

    return (
      <div
        className="rcd-item"
        key={item.id}
      >
        {itemContent}
      </div>
    );
  };

  return (
    <div
      className="rcd-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="rcd-drawer">

        {/* Header */}
        <div className="rcd-header">
          <div>
            <h2>Related Category Details</h2>
            <p>
              Explore all connected categories and records.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rcd-close"
            type="button"
          >
            <FaTimes />
          </button>
        </div>

        {loading ? (
          <div className="rcd-loader">
            Loading related details...
          </div>
        ) : !selectedDetails ? (
          <div className="rcd-empty">
            No related details available.
          </div>
        ) : (
          <div className="rcd-body">

            {/* Selected Category */}
            <div className="rcd-selected-card">
              <div className="rcd-selected-image">
                {selectedDetails.image_url ||
                selectedDetails.logo ? (
                  <img
                    src={
                      selectedDetails.image_url ||
                      selectedDetails.logo
                    }
                    alt={selectedDetails.name || "Category"}
                  />
                ) : (
                  "📁"
                )}
              </div>

              <div>
                <span>
                  {config.title.toUpperCase()}
                </span>

                <h3>{selectedDetails.name}</h3>

                <small>
                  Code: {selectedDetails.code || "N/A"}
                  {" "} | Sequence:{" "}
                  {selectedDetails.sequence ?? "N/A"}
                </small>

                {selectedDetails.service_category_name && (
                  <small>
                    Service:{" "}
                    {selectedDetails.service_category_name}
                  </small>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="rcd-summary">
              {config.sections.map((section) => {
                const items = getValidItems(section.key);

                if (items.length === 0) return null;

                return (
                  <div
                    className="rcd-summary-card"
                    key={section.key}
                  >
                    <span>{section.title}</span>
                    <strong>{items.length}</strong>
                  </div>
                );
              })}
            </div>

            {/* Dynamic Sections */}
            {config.sections.map((section) => {
              const items = getValidItems(section.key);

              if (items.length === 0) return null;

              return (
                <div
                  className="rcd-section"
                  key={section.key}
                >
                  <div className="rcd-section-heading">
                    <h3>{section.title}</h3>
                    <span>{items.length}</span>
                  </div>

                  <div className="rcd-list">
                    {items.map((item) =>
                      renderItem(item, section)
                    )}
                  </div>
                </div>
              );
            })}

          </div>
        )}
      </div>
    </div>
  );
};

export default Categoryrelated;
