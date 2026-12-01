import React, { useState, useRef } from 'react';

import { useParams, useNavigate, useLocation } from 'react-router-dom';
import styles from './ItemDetail.module.scss';
import { useInventory } from '../../context/InventoryContext';
import { useToast } from '../../context/ToastContext';
import { CustomDropdown, ConfirmModal } from '../../components/common';
import { useCart } from '../../context/CartContext';
import type { StockStatus } from '../../types/Dashboard.types';
import { getErrorMessage } from '../../utils/error';

const ItemDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { getProductById, deleteProduct, updateProduct, categories, materials, addCategory, addMaterial } = useInventory();
    const { showToast } = useToast();
    const { addToCart } = useCart();
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const product = id ? getProductById(id) : undefined;

    const nameInputRef = useRef<HTMLInputElement>(null);
    const skuInputRef = useRef<HTMLInputElement>(null);
    const priceInputRef = useRef<HTMLInputElement>(null);
    const weightInputRef = useRef<HTMLInputElement>(null);

    const [isEditing, setIsEditing] = useState<boolean>(location.state?.edit || false);
    const [editForm, setEditForm] = useState({
        name: product?.name ?? '',
        sku: product?.sku ?? '',
        category: (product?.category ?? '') as string,
        material: (product?.material ?? '') as string,
        weight: product?.weight ?? 0,
        makingCharge: product?.makingCharge ?? 0,
        wastagePercent: product?.wastagePercent ?? 0,
        stoneCost: product?.stoneCost ?? 0,
        status: (product?.status ?? '') as StockStatus,
        quantity: product?.quantity ?? 1
    });
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const getStatusClass = (status: string) => {
        switch (status) {
            case 'In Stock': return styles.inStock;
            case 'Low Stock': return styles.lowStock;
            case 'Out of Stock': return styles.outOfStock;
            default: return '';
        }
    };

    if (!product) {
        return (
            <div className={styles.container}>
                <p>Product not found.</p>
                <button onClick={() => navigate('/dashboard/inventory')}>Back to Inventory</button>
            </div>
        );
    }

    const handleDeleteClick = () => {
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        setIsDeleting(true);
        try {
            await deleteProduct(product.id);
            showToast('Product deleted successfully', 'success');
            setIsDeleteModalOpen(false);
            navigate('/dashboard/inventory');
        } catch (err) {
            console.error('Failed to delete product:', err);
            showToast(getErrorMessage(err, 'Failed to delete product'), 'error');
            setIsDeleting(false);
        }
    };


    const handleEditToggle = () => {
        if (isEditing) {
            // Cancel edit: reset form
            setEditForm({
                name: product.name,
                sku: product.sku,
                category: product.category,
                material: product.material,
                weight: product.weight,
                makingCharge: product.makingCharge ?? 0,
                wastagePercent: product.wastagePercent ?? 0,
                stoneCost: product.stoneCost ?? 0,
                status: product.status,
                quantity: product.quantity ?? 1
            });
        }
        setIsEditing(!isEditing);
    };

    const validateEditForm = (): boolean => {
        if (!editForm.name) {
            showToast('Please fill in the product name', 'error');
            nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => nameInputRef.current?.focus(), 500);
            return false;
        }
        if (!editForm.sku) {
            showToast('Please fill in the SKU', 'error');
            skuInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => skuInputRef.current?.focus(), 500);
            return false;
        }
        if (editForm.makingCharge === undefined || editForm.makingCharge === null || editForm.makingCharge < 0) {
            showToast('Please enter a valid making charge', 'error');
            priceInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => priceInputRef.current?.focus(), 500);
            return false;
        }
        if (!editForm.weight || editForm.weight <= 0) {
            showToast('Please enter a valid weight', 'error');
            weightInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => weightInputRef.current?.focus(), 500);
            return false;
        }
        return true;
    };

    const handleSave = async () => {
        if (!validateEditForm()) return;

        try {
            await updateProduct(product.id, editForm);
            setIsEditing(false);
            showToast('Product updated successfully', 'success');
        } catch (err) {
            console.error('Failed to update product:', err);
            showToast(getErrorMessage(err, 'Failed to update product'), 'error');
        }
    };


    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setEditForm(prev => ({
            ...prev,
            [name]: ['weight', 'makingCharge', 'wastagePercent', 'stoneCost', 'quantity'].includes(name) 
                ? Number.parseFloat(value) || 0 
                : value
        }));
    };

    const handleAddToCart = () => {
        if (product) {
            addToCart(product);
            showToast('Added to cart successfully', 'success');
        }
    };

    // Use product image or placeholder
    const mainImage = selectedImage || product.images?.[0] || 'https://via.placeholder.com/600';

    return (
        <div className={styles.container}>
            {/* Breadcrumbs */}
            <nav className={styles.breadcrumbs}>
                <button type="button" onClick={() => navigate('/dashboard')}>Dashboard</button>
                <span className={`material-symbols-outlined ${styles.icon}`}>chevron_right</span>
                <button type="button" onClick={() => navigate('/dashboard/inventory')}>Inventory</button>
                <span className={`material-symbols-outlined ${styles.icon}`}>chevron_right</span>
                <span className={styles.current}>{isEditing ? 'Edit Product' : 'Product Details'}</span>
            </nav>

            {/* Header Actions */}
            <div className={styles.headerActions}>
                {isEditing ? (
                    <>
                        <button className={styles.deleteBtn} onClick={handleEditToggle}>
                            <span className="material-symbols-outlined">close</span>
                            <span>Cancel</span>
                        </button>
                        <button className={styles.editBtn} onClick={handleSave}>
                            <span className="material-symbols-outlined">save</span>
                            <span>Save Changes</span>
                        </button>
                    </>
                ) : (
                    <>
                        <button className={styles.deleteBtn} onClick={handleDeleteClick}>
                            <span className="material-symbols-outlined">delete</span>
                            <span>Delete</span>
                        </button>
                        <button className={styles.editBtn} onClick={handleEditToggle}>
                            <span className="material-symbols-outlined">edit</span>
                            <span>Edit Product</span>
                        </button>
                        <button className={styles.addToCartBtn} onClick={handleAddToCart}>
                            <span className="material-symbols-outlined">shopping_cart</span>
                            <span>Add to Cart</span>
                        </button>
                    </>
                )}
            </div>

            {/* Main Layout */}
            <div className={styles.productLayout}>
                {/* Left Column: Gallery */}
                <div className={styles.gallerySection}>
                    <div className={styles.mainImage}>
                        <div className={`${styles.stockFiles} ${!isEditing ? getStatusClass(product.status) : ''}`}>
                            {isEditing ? (
                                <CustomDropdown
                                    options={['In Stock', 'Low Stock', 'Out of Stock']}
                                    value={editForm.status}
                                    onChange={(val) => setEditForm(prev => ({ ...prev, status: val as StockStatus }))}
                                />
                            ) : product.status}
                        </div>
                        <img src={mainImage} alt={product.name} />
                    </div>
                    <div className={styles.thumbnails}>
                        {product.images?.map((img, idx) => (
                            <button
                                key={img}
                                className={mainImage === img ? styles.active : ''}
                                onClick={() => setSelectedImage(img)}
                            >
                                <img src={img} alt={`View ${idx + 1}`} />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Right Column: Details */}
                <div className={styles.detailsSection}>
                    {/* Info Card */}
                    <div className={styles.infoCard}>
                        <div className={styles.meta}>
                            {isEditing ? (
                                <input
                                    ref={skuInputRef}
                                    type="text"
                                    name="sku"
                                    value={editForm.sku}
                                    onChange={handleInputChange}
                                    className={styles.input}
                                    placeholder="SKU"
                                />
                            ) : (
                                <span className={styles.sku}>SKU: {product.sku}</span>
                            )}
                            <span>•</span>
                            <span>{product.material} ({product.category})</span>
                        </div>
                        {isEditing ? (
                            <input
                                ref={nameInputRef}
                                type="text"
                                name="name"
                                value={editForm.name}
                                onChange={handleInputChange}
                                className={`${styles.input} ${styles.largeInput}`}
                                placeholder="Product Name"
                            />
                        ) : (
                            <h1>{product.name}</h1>
                        )}
                        <p>Handcrafted jewellery piece featuring {product.material} finish and premium quality assurance.</p>
                    </div>

                    {/* Stats Grid */}
                    <div className={styles.statsGrid}>
                        <div className={styles.statItem}>
                            <div className={styles.label}>
                                <span className="material-symbols-outlined">scale</span>
                                <span>Gross Wt.</span>
                            </div>
                            <div className={styles.value}>
                                {isEditing ? (
                                    <input
                                        ref={weightInputRef}
                                        type="number"
                                        name="weight"
                                        value={editForm.weight}
                                        onChange={handleInputChange}
                                        className={styles.input}
                                        step="0.01"
                                    />
                                ) : `${product.weight.toFixed(2)}g`}
                            </div>
                        </div>
                        <div className={styles.statItem}>
                            <div className={styles.label}>
                                <span className="material-symbols-outlined">diamond</span>
                                <span>Purity</span>
                            </div>
                            <div className={styles.value}>
                                {isEditing ? (
                                    <CustomDropdown
                                        options={materials}
                                        value={editForm.material}
                                        onChange={(val) => setEditForm(prev => ({ ...prev, material: val }))}
                                        allowCustom={true}
                                        onAddOption={addMaterial}
                                    />
                                ) : product.material}
                            </div>
                        </div>
                        <div className={styles.statItem}>
                            <div className={styles.label}>
                                <span className="material-symbols-outlined">inventory</span>
                                <span>Stock</span>
                            </div>
                            <div className={styles.value}>
                                {isEditing ? (
                                    <input
                                        type="number"
                                        name="quantity"
                                        value={editForm.quantity}
                                        onChange={handleInputChange}
                                        className={styles.input}
                                        step="1"
                                    />
                                ) : `${product.quantity ?? 1} Units`}
                            </div>
                        </div>
                        <div className={styles.statItem}>
                            <div className={styles.label}>
                                <span className="material-symbols-outlined">category</span>
                                <span>Type</span>
                            </div>
                            <div className={styles.value}>
                                {isEditing ? (
                                    <CustomDropdown
                                        options={categories}
                                        value={editForm.category}
                                        onChange={(val) => setEditForm(prev => ({ ...prev, category: val }))}
                                        allowCustom={true}
                                        onAddOption={addCategory}
                                    />
                                ) : product.category}
                            </div>
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className={styles.pricingCard}>
                        <div className={styles.priceBlock}>
                            <div className={styles.label}>Making Charge (₹)</div>
                            {isEditing ? (
                                <input
                                    ref={priceInputRef}
                                    type="number"
                                    name="makingCharge"
                                    value={editForm.makingCharge}
                                    onChange={handleInputChange}
                                    className={styles.input}
                                    placeholder="0.00"
                                />
                            ) : (
                                <div className={styles.amount}>₹{(product.makingCharge ?? 0).toLocaleString('en-IN')}</div>
                            )}

                        </div>
                        <div className={styles.priceBlock}>
                            <div className={styles.label}>Wastage (%)</div>
                            {isEditing ? (
                                <input
                                    type="number"
                                    name="wastagePercent"
                                    value={editForm.wastagePercent}
                                    onChange={handleInputChange}
                                    className={styles.input}
                                    placeholder="0"
                                    step="0.01"
                                />
                            ) : (
                                <div className={styles.amount}>{product.wastagePercent ?? 0}%</div>
                            )}
                        </div>
                        <div className={styles.priceBlock}>
                            <div className={styles.label}>Stone Cost (₹)</div>
                            {isEditing ? (
                                <input
                                    type="number"
                                    name="stoneCost"
                                    value={editForm.stoneCost}
                                    onChange={handleInputChange}
                                    className={styles.input}
                                    placeholder="0.00"
                                />
                            ) : (
                                <div className={styles.amount}>₹{(product.stoneCost ?? 0).toLocaleString('en-IN')}</div>
                            )}
                        </div>
                    </div>

                    {/* Specs */}
                    <div className={styles.specsCard}>
                        <h3>
                            <span className="material-symbols-outlined">manufacturing</span>
                            <span>Technical Specifications</span>
                        </h3>
                        <div className={styles.specsGrid}>
                            <div className={styles.specItem}>
                                <span className={styles.label}>Net Weight</span>
                                <span className={styles.value}>{product.weight.toFixed(2)} grams</span>
                            </div>
                            <div className={styles.specItem}>
                                <span className={styles.label}>Material</span>
                                <span className={styles.value}>{product.material}</span>
                            </div>
                            <div className={styles.specItem}>
                                <span className={styles.label}>Hallmarked</span>
                                <span className={styles.value}>
                                    <span className={`material-symbols-outlined ${styles.check}`}>check_circle</span>
                                    <span>Yes (BIS)</span>
                                </span>
                            </div>
                            <div className={styles.specItem}>
                                <span className={styles.label}>Category</span>
                                <span className={styles.value}>{product.category}</span>
                            </div>
                            <div className={styles.specItem}>
                                <span className={styles.label}>Date Added</span>
                                <span className={styles.value}>{new Date().toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>

                    {isEditing && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                            <button className={styles.editBtn} onClick={handleSave} style={{ width: '100%', justifyContent: 'center' }}>
                                <span className="material-symbols-outlined">save</span>
                                <span>Save Changes</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmModal 
                isOpen={isDeleteModalOpen}
                title="Delete Product"
                message={`Are you sure you want to delete "${product.name}"? This action cannot be undone.`}
                onConfirm={confirmDelete}
                onCancel={() => setIsDeleteModalOpen(false)}
                isLoading={isDeleting}
            />
        </div>
    );
};

export default ItemDetail;
