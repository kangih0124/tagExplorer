import { useState } from "react";
import {
  getAllFavorites,
  addFavorite,
  removeFavorite,
  type Favorite,
} from "../favorites";

/** 즐겨찾기 CRUD 및 드롭다운 상태 관리 */
export function useFavorites() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [showFavDropdown, setShowFavDropdown] = useState(false);
  const [favSelectedIndex, setFavSelectedIndex] = useState(-1);

  async function refreshFavorites() {
    const list = await getAllFavorites();
    setFavorites(list);
  }

  async function handleAddFavorite(path: string) {
    const name = path.split("\\").filter(Boolean).pop() || path;
    await addFavorite(path, name);
    await refreshFavorites();
  }

  async function handleRemoveFavorite(id: number) {
    await removeFavorite(id);
    await refreshFavorites();
  }

  return {
    favorites,
    showFavDropdown,
    setShowFavDropdown,
    favSelectedIndex,
    setFavSelectedIndex,
    refreshFavorites,
    handleAddFavorite,
    handleRemoveFavorite,
  };
}
