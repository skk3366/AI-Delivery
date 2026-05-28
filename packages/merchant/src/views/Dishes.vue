<template>
  <div class="main-body">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h2>菜品管理</h2>
      <div>
        <button class="btn" @click="openCategoryModal()">新增分类</button>
        <button class="btn btn-primary" @click="openDishModal()">新增菜品</button>
      </div>
    </div>

    <div v-if="categories.length === 0" style="text-align: center; padding: 40px; color: #999;">
      暂无分类，请先添加分类
    </div>

    <div v-for="category in categories" :key="category.id" class="card" style="margin-bottom: 20px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
        <h3>{{ category.name }}</h3>
        <div>
          <button class="btn" @click="openCategoryModal(category)">编辑</button>
          <button class="btn btn-danger" @click="deleteCategory(category.id)">删除</button>
        </div>
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>名称</th>
              <th>价格</th>
              <th>库存</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="dish in category.dishes" :key="dish.id">
              <td>{{ dish.name }}</td>
              <td>¥{{ Number(dish.price).toFixed(2) }}</td>
              <td>{{ dish.stock === -1 ? '不限' : dish.stock }}</td>
              <td>
                <button
                  :class="['btn', dish.status === 'on' ? 'btn-success' : 'btn-secondary']"
                  style="padding: 4px 8px; font-size: 12px;"
                  @click="toggleDishStatus(dish)"
                >
                  {{ dish.status === 'on' ? '上架' : '下架' }}
                </button>
              </td>
              <td>
                <button class="btn" @click="openDishModal(dish)">编辑</button>
                <button class="btn btn-danger" @click="handleDeleteDish(dish.id)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Category Modal -->
    <div v-if="showCategoryModal" class="modal-overlay" @click.self="closeCategoryModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingCategory ? '编辑分类' : '新增分类' }}</h3>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">分类名称</label>
            <input v-model="categoryForm.name" class="form-input" type="text" placeholder="请输入分类名称" />
          </div>
          <div class="form-group">
            <label class="form-label">排序</label>
            <input v-model.number="categoryForm.sortOrder" class="form-input" type="number" placeholder="排序顺序" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="closeCategoryModal">取消</button>
          <button class="btn btn-primary" @click="saveCategory">保存</button>
        </div>
      </div>
    </div>

    <!-- Dish Modal -->
    <div v-if="showDishModal" class="modal-overlay" @click.self="closeDishModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingDish ? '编辑菜品' : '新增菜品' }}</h3>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">菜品名称</label>
            <input v-model="dishForm.name" class="form-input" type="text" placeholder="请输入菜品名称" />
          </div>
          <div class="form-group">
            <label class="form-label">所属分类</label>
            <select v-model.number="dishForm.categoryId" class="form-input">
              <option value="">请选择分类</option>
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">描述</label>
            <textarea v-model="dishForm.description" class="form-input" rows="3" placeholder="请输入菜品描述"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">价格</label>
            <input v-model.number="dishForm.price" class="form-input" type="number" step="0.01" placeholder="请输入价格" />
          </div>
          <div class="form-group">
            <label class="form-label">库存</label>
            <input v-model.number="dishForm.stock" class="form-input" type="number" placeholder="-1表示不限" />
          </div>
          <div class="form-group">
            <label class="form-label">图片URL</label>
            <input v-model="dishForm.image" class="form-input" type="text" placeholder="请输入图片URL" />
          </div>
          <div class="form-group">
            <label class="form-label">排序</label>
            <input v-model.number="dishForm.sortOrder" class="form-input" type="number" placeholder="排序顺序" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="closeDishModal">取消</button>
          <button class="btn btn-primary" @click="saveDish">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  getDishes,
  createDish,
  updateDish,
  deleteDish as deleteDishApi
} from '../api/dishes'

interface Category {
  id: number
  name: string
  sortOrder: number
  dishes: Dish[]
}

interface Dish {
  id: number
  name: string
  categoryId: number
  description: string
  price: number
  stock: number
  image: string
  sortOrder: number
  status: 'on' | 'off'
}

const categories = ref<Category[]>([])
const showCategoryModal = ref(false)
const showDishModal = ref(false)
const editingCategory = ref<Category | null>(null)
const editingDish = ref<Dish | null>(null)

const categoryForm = ref({
  name: '',
  sortOrder: 0
})

const dishForm = ref({
  name: '',
  categoryId: 0,
  description: '',
  price: 0,
  stock: -1,
  image: '',
  sortOrder: 0
})

const loadMenu = async () => {
  try {
    const data = await getDishes() as unknown as Category[]
    categories.value = data
  } catch (error) {
    console.error('Failed to load menu:', error)
  }
}

const openCategoryModal = (category?: Category) => {
  editingCategory.value = category || null
  if (category) {
    categoryForm.value = {
      name: category.name,
      sortOrder: category.sortOrder
    }
  } else {
    categoryForm.value = {
      name: '',
      sortOrder: 0
    }
  }
  showCategoryModal.value = true
}

const closeCategoryModal = () => {
  showCategoryModal.value = false
  editingCategory.value = null
  categoryForm.value = { name: '', sortOrder: 0 }
}

const saveCategory = async () => {
  try {
    if (editingCategory.value) {
      await updateDish(editingCategory.value.id, { type: 'category', ...categoryForm.value })
    } else {
      await createDish({ type: 'category', ...categoryForm.value })
    }
    closeCategoryModal()
    await loadMenu()
  } catch (error) {
    console.error('Failed to save category:', error)
  }
}

const deleteCategory = async (id: number) => {
  if (!confirm('确定要删除这个分类吗？')) return
  try {
    await deleteDishApi(id, 'category')
    await loadMenu()
  } catch (error) {
    console.error('Failed to delete category:', error)
  }
}

const openDishModal = (dish?: Dish) => {
  editingDish.value = dish || null
  if (dish) {
    dishForm.value = {
      name: dish.name,
      categoryId: dish.categoryId,
      description: dish.description,
      price: dish.price,
      stock: dish.stock,
      image: dish.image,
      sortOrder: dish.sortOrder
    }
  } else {
    dishForm.value = {
      name: '',
      categoryId: 0,
      description: '',
      price: 0,
      stock: -1,
      image: '',
      sortOrder: 0
    }
  }
  showDishModal.value = true
}

const closeDishModal = () => {
  showDishModal.value = false
  editingDish.value = null
  dishForm.value = {
    name: '',
    categoryId: 0,
    description: '',
    price: 0,
    stock: -1,
    image: '',
    sortOrder: 0
  }
}

const saveDish = async () => {
  try {
    if (editingDish.value) {
      await updateDish(editingDish.value.id, dishForm.value)
    } else {
      await createDish({ type: 'dish', ...dishForm.value })
    }
    closeDishModal()
    await loadMenu()
  } catch (error) {
    console.error('Failed to save dish:', error)
  }
}

const handleDeleteDish = async (id: number) => {
  if (!confirm('确定要删除这个菜品吗？')) return
  try {
    await deleteDishApi(id, 'dish')
    await loadMenu()
  } catch (error) {
    console.error('Failed to delete dish:', error)
  }
}

const toggleDishStatus = async (dish: Dish) => {
  try {
    await updateDish(dish.id, {
      status: dish.status === 'on' ? 'off' : 'on'
    })
    await loadMenu()
  } catch (error) {
    console.error('Failed to toggle dish status:', error)
  }
}

onMounted(() => {
  loadMenu()
})
</script>

<style scoped>
.btn-danger {
  background: #dc3545;
  color: white;
  border-color: #dc3545;
}

.btn-danger:hover {
  background: #c82333;
  border-color: #bd2130;
}

.btn-secondary {
  background: #6c757d;
  color: white;
  border-color: #6c757d;
}

.btn-secondary:hover {
  background: #5a6268;
  border-color: #545b62;
}

.btn-success {
  background: #28a745;
  color: white;
  border-color: #28a745;
}

.btn-success:hover {
  background: #218838;
  border-color: #1e7e34;
}
</style>
