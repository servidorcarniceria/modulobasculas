import {
  getAllProductsDb,
  getProductByIdDb,
  createProductDb,
  updateProductDb,
  deleteProductDb,
} from '../models/productModel.js';

export const getAllProducts = async (req, res) => {
  try {
    const products = await getAllProductsDb();
    const formattedProducts = products.map(p => ({
      ...p,
      availableForDelivery: p.availableForDelivery === 1
    }));
    res.json(formattedProducts);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ message: 'Error interno del servidor al obtener productos.' });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await getProductByIdDb(id);

    if (product) {
      product.availableForDelivery = product.availableForDelivery === 1;
      res.json(product);
    } else {
      res.status(404).json({ message: 'Producto no encontrado' });
    }
  } catch (error) {
    console.error('Error al obtener producto por ID:', error);
    res.status(500).json({ message: 'Error interno del servidor al obtener el producto.' });
  }
};

export const createProduct = async (req, res) => {
  const newProductData = req.body;

  try {
    const currentProducts = await getAllProductsDb();
    const lastProduct = currentProducts.reduce((prev, current) => {
      const prevNum = parseInt(prev.id.replace('prod-', '')) || 0;
      const currentNum = parseInt(current.id.replace('prod-', '')) || 0;
      return (prevNum > currentNum) ? prev : current;
    }, { id: 'prod-000' });

    const nextIdNum = parseInt(lastProduct.id.replace('prod-', '')) + 1;
    newProductData.id = `prod-${String(nextIdNum).padStart(3, '0')}`;

    const newProduct = await createProductDb(newProductData);
    console.log('Nuevo producto creado:', newProduct);
    res.status(201).json({ message: 'Producto creado con éxito', product: newProduct });
  } catch (error) {
    console.error('Error al crear producto:', error);
    if (error.message.includes('El ID del producto ya existe.')) {
      return res.status(409).json({ message: error.message });
    }
    res.status(500).json({ message: 'Error interno del servidor al crear producto.' });
  }
};

export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const updatedData = req.body;

  try {
    const updatedProduct = await updateProductDb(id, updatedData);

    if (updatedProduct) {
      updatedProduct.availableForDelivery = updatedProduct.availableForDelivery === 1;
      console.log('Producto actualizado:', updatedProduct);
      res.json({ message: 'Producto actualizado con éxito', product: updatedProduct });
    } else {
      res.status(404).json({ message: 'Producto no encontrado para actualizar' });
    }
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ message: 'Error interno del servidor al actualizar producto.' });
  }
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;

  try {
    const deleted = await deleteProductDb(id);

    if (deleted) {
      console.log('Producto eliminado con ID:', id);
      res.status(200).json({ message: 'Producto eliminado con éxito' });
    } else {
      res.status(404).json({ message: 'Producto no encontrado para eliminar' });
    }
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ message: 'Error interno del servidor al eliminar producto.' });
  }
};