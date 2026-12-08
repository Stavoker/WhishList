export type Person = {
  id: string;
  displayName: string;
};

export type Wish = {
  id: string;
  userId: string;
  name: string;
  url: string;
  imageUrl: string | null;
  createdAt: string;
};

export type ShopData = {
  me: Person;
  email: string;
  partner: Person | null;
  inviteCode: string | null;
  items: Wish[];
};
