import { useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface Pet {
  id: string;
  name: string;
  type: string;
  breed: string;
  age: string;
  emoji: string;
  notes?: string;
}

interface PetManagerProps {
  pets: Pet[];
  onPetsChange: (pets: Pet[]) => void;
  selectedPet: Pet | null;
  onSelectPet: (pet: Pet) => void;
  maxPets?: number | "unlimited";
}

const petEmojis: Record<string, string> = {
  dog: "🐕",
  cat: "🐈",
  bird: "🦜",
  rabbit: "🐰",
  hamster: "🐹",
  fish: "🐠",
  turtle: "🐢",
  other: "🐾",
};

const PetManager = ({ pets, onPetsChange, selectedPet, onSelectPet, maxPets }: PetManagerProps) => {
  const [open, setOpen] = useState(false);
  const [newPet, setNewPet] = useState({
    name: "",
    type: "dog",
    breed: "",
    age: "",
    details: "",
  });
  const { toast } = useToast();
  const maxAllowed = typeof maxPets === "number" ? maxPets : null;
  const atLimit = maxAllowed !== null && pets.length >= maxAllowed;

  const handleAddPet = () => {
    if (atLimit) {
      toast({
        title: "Plan limit reached",
        description: `Your current plan allows up to ${maxAllowed} pet profile${
          maxAllowed === 1 ? "" : "s"
        }.`,
        variant: "destructive",
      });
      return;
    }
    if (!newPet.name || !newPet.breed || !newPet.age || (newPet.type === "other" && !newPet.details)) {
      toast({
        title: "Missing Information",
        description: "Please fill in all pet details",
        variant: "destructive",
      });
      return;
    }

    const pet: Pet = {
      id: Date.now().toString(),
      ...newPet,
      emoji: petEmojis[newPet.type],
      notes: newPet.type === "other" ? newPet.details : undefined,
    };

    const updatedPets = [...pets, pet];
    onPetsChange(updatedPets);
    onSelectPet(pet);

    toast({
      title: "Pet Added!",
      description: `${pet.name} has been added successfully`,
    });

    setNewPet({ name: "", type: "dog", breed: "", age: "", details: "" });
    setOpen(false);
  };

  const handleDeletePet = (petId: string) => {
    const updatedPets = pets.filter((p) => p.id !== petId);
    onPetsChange(updatedPets);

    if (selectedPet?.id === petId && updatedPets.length > 0) {
      onSelectPet(updatedPets[0]);
    } else if (updatedPets.length === 0) {
      onSelectPet(null);
    }

    toast({
      title: "Pet Removed",
      description: "Pet has been removed from your account",
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Your Pets</h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-primary hover:bg-primary/90" disabled={atLimit}>
              <Plus className="w-4 h-4 mr-2" />
              Add Pet
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add a New Pet</DialogTitle>
              <DialogDescription>Provide your pet’s details to personalize their care plan.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Pet Name</Label>
                <Input
                  id="name"
                  value={newPet.name}
                  onChange={(e) => setNewPet({ ...newPet, name: e.target.value })}
                  placeholder="e.g., Max"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Pet Type</Label>
                <Select
                  value={newPet.type}
                  onValueChange={(value) => setNewPet((prev) => ({ ...prev, type: value, details: value === "other" ? prev.details : "" }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dog">Dog 🐕</SelectItem>
                    <SelectItem value="cat">Cat 🐈</SelectItem>
                    <SelectItem value="bird">Bird 🦜</SelectItem>
                    <SelectItem value="rabbit">Rabbit 🐰</SelectItem>
                    <SelectItem value="hamster">Hamster 🐹</SelectItem>
                    <SelectItem value="fish">Fish 🐠</SelectItem>
                    <SelectItem value="turtle">Turtle 🐢</SelectItem>
                    <SelectItem value="other">Other 🐾</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newPet.type === "other" && (
                <div className="space-y-2">
                  <Label htmlFor="details">Animal details</Label>
                  <Input
                    id="details"
                    value={newPet.details}
                    onChange={(e) => setNewPet({ ...newPet, details: e.target.value })}
                    placeholder="e.g., Hedgehog with quills trimmed"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="breed">Breed</Label>
                <Input
                  id="breed"
                  value={newPet.breed}
                  onChange={(e) => setNewPet({ ...newPet, breed: e.target.value })}
                  placeholder="e.g., Golden Retriever"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  value={newPet.age}
                  onChange={(e) => setNewPet({ ...newPet, age: e.target.value })}
                  placeholder="e.g., 3 years"
                />
              </div>
              <Button onClick={handleAddPet} className="w-full bg-primary hover:bg-primary/90" disabled={atLimit}>
                Add Pet
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {atLimit && (
        <p className="text-xs text-muted-foreground">
          You’ve reached your plan’s pet limit. Upgrade to add more pets.
        </p>
      )}

      {pets.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground mb-4">No pets added yet</p>
          <p className="text-sm text-muted-foreground">Add your first pet to start getting personalized advice</p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {pets.map((pet) => (
            <Card
              key={pet.id}
              className={`p-4 cursor-pointer transition-all duration-200 ${
                selectedPet?.id === pet.id
                  ? "border-2 border-primary bg-primary/5"
                  : "border-2 border-transparent hover:border-primary/50"
              }`}
              onClick={() => onSelectPet(pet)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl">
                    {pet.emoji}
                  </div>
                  <div>
                    <h4 className="font-semibold">{pet.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {pet.breed} • {pet.age}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePet(pet.id);
                  }}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default PetManager;
