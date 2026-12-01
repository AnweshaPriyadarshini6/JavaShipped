
function DrinkCard({ drink, index, onOrder }) {
  return (
    <article className="drink-card">
      <div className={`drink-art drink-art-${index + 1}`}>
        <img
          src={`/images/images/${drink.image}`}
          alt={drink.name}
          className="drink-image"
        />

        <span className="drink-number">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div className="drink-details">
        <p className="drink-category">{drink.category}</p>

        <h3>{drink.name}</h3>

        <p className="drink-description">
          {drink.description}
        </p>

        <div className="drink-footer">
          <span className="price">₹{drink.price}</span>

          <button
            className="add-button"
            type="button"
            onClick={() => onOrder(drink)}
          >
            ORDER NOW <span>↗</span>
          </button>
        </div>
      </div>
    </article>
  )
}

export default DrinkCard
