import type { NavigatorScreenParams } from '@react-navigation/native';

export type StackParamList = {
  /** `openedAt` makes re-opening the same book count as a new request. */
  Home: { bookId?: string; openedAt?: number } | undefined;
  AllBooks: undefined;
  AddExpense: { expenseId?: string; bookId?: string; createdCategoryId?: string } | undefined;
  Stats: { bookId?: string } | undefined;
  BookEdit: { bookId?: string } | undefined;
  CategoryEdit: { categoryId?: string; selectForExpense?: boolean } | undefined;
  Settings: undefined;
  ManageCategories: undefined;
};

export type DrawerParamList = {
  Main: NavigatorScreenParams<StackParamList> | undefined;
};
