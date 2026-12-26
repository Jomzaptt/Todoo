import { create } from "zustand";
import { showToast } from "../components/Toast";
import { createTodoStoreSlice, type TodoState } from "../core";
import { repository } from "../storage";

export const useTodoStore = create<TodoState>(
  createTodoStoreSlice(repository, {
    onError: (_, message) => showToast(message, "error"),
  })
);
