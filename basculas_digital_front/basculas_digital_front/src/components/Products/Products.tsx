import type React from "react";
import { useState, useEffect, useCallback } from 'react';
import ProductDetail from '../ProductDetail/ProductDetail';
import EditProductForm from '../EditProductForm/EditProductForm';
import './Products.css';

import productCabecera from '../../assets/img/Cabecera.jpg';
import productTruto from '../../assets/img/truto.png';
import productQuesoFresco from '../../assets/img/queso.png';
import productPan from '../../assets/img/pan.png';
import productLeche from '../../assets/img/leche.png';

import type { Product } from '../../interfaces/interfaces';

// Mapeo de nombres de productos a URLs de imágenes
const productImages: { [key: string]: string } = {
  'Carnes Premium Angus': productCabecera,
  'Truto Entero de Pollo': productTruto,
  'Queso Fresco de Cabra Santa Emilia': productQuesoFresco,
  'Pan Amasado Artesanal': productPan,
  'Leche Descremada Loncoleche': productLeche,
};

// Asegúrate de que esta URL coincida con la de tu backend
const API_BASE_URL = 'http://localhost:3000';

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/products`);
      if (!response.ok) {
        throw new Error('Error al obtener los productos.');
      }
      const data: Product[] = await response.json();
      
      const productsWithImages = data.map(product => ({
        ...product,
        imageUrl: productImages[product.name] || 'ruta/a/imagen/por/defecto.jpg',
      }));
      
      setProducts(productsWithImages);
    } catch (err) {
      setError((err as Error).message);
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setIsEditing(false);
  };

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleSaveProduct = async (updatedProduct: Product) => {
    setLoading(true);
    setError(null);
    try {
      const { /*imageUrl: _imageUrl,*/ ...productData } = updatedProduct;

      const response = await fetch(`${API_BASE_URL}/api/products/${updatedProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar el producto.');
      }
      
      await fetchProducts();

      setSelectedProduct(null);
      setIsEditing(false);

      alert(`Producto "${updatedProduct.name}" actualizado con éxito.`);
    } catch (err) {
      setError((err as Error).message);
      console.error('Error saving product:', err);
    } finally {
      setLoading(false);
    }
};


  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  if (loading) {
    return <div className="products-container">Cargando productos...</div>;
  }

  if (error) {
    return <div className="products-container">Error: {error}</div>;
  }

  return (
    <div className="products-container">
      <h2>Nuestros Productos</h2>
      <div className="products-layout">
        <div className="products-list-column">
          <div className="products-grid">
            {products.map((product: Product) => (
              <div
                key={product.id}
                className={`product-card ${selectedProduct?.id === product.id ? 'product-card-selected' : ''}`}
                onClick={() => handleProductClick(product)}
              >
                <img src={product.imageUrl} alt={product.name} className="product-image" />
                <div className="product-info">
                  <h3 className="product-name">{product.name}</h3>
                  <p className="product-description">{product.description}</p>
                  <p className="product-price">${product.priceRetail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="product-detail-column">
          {selectedProduct ? (
            isEditing ? (
              <EditProductForm
                product={selectedProduct}
                onSave={handleSaveProduct}
                onCancel={handleCancelEdit}
              />
            ) : (
              <>
                <ProductDetail product={selectedProduct} />
                <div className="product-detail-actions">
                  <button onClick={handleEditClick} className="edit-product-button">
                    Editar Producto
                  </button>
                </div>
              </>
            )
          ) : (
            <p className="no-product-selected-message">
              Selecciona un producto de la lista para ver sus detalles.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Products;