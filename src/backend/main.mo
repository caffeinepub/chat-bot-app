import Text "mo:core/Text";
import Array "mo:core/Array";
import Time "mo:core/Time";
import List "mo:core/List";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Int "mo:core/Int";

actor {
  type Message = {
    sender : Text;
    content : Text;
    timestamp : Time.Time;
  };

  module Message {
    public func compare(message1 : Message, message2 : Message) : Order.Order {
      Int.compare(message1.timestamp, message2.timestamp);
    };
  };

  let conversation = List.empty<Message>();
  let botResponses = [
    ("hello", "Hello! How can I assist you today?"),
    ("help", "I'm here to help! What do you need assistance with?"),
    ("how are you", "I'm just a bot, but I'm doing great! How can I help you?"),
    ("weather", "I'm not sure about the weather, but I hope it's nice where you are!"),
    ("thank you", "You're welcome! Let me know if you have any other questions."),
    ("bye", "Goodbye! Have a great day!"),
  ];

  func findBotResponse(userMessage : Text) : Text {
    for ((keyword, response) in botResponses.values()) {
      if (userMessage.toLower().contains(#text(keyword))) {
        return response;
      };
    };
    "I'm sorry, I didn't understand that. Could you please rephrase?";
  };

  public shared ({ caller }) func sendMessage(message : Text) : async Text {
    let userMessage = {
      sender = "user";
      content = message;
      timestamp = Time.now();
    };
    conversation.add(userMessage);

    let botResponse = findBotResponse(message);
    let botMessage = {
      sender = "bot";
      content = botResponse;
      timestamp = Time.now();
    };
    conversation.add(botMessage);
    botResponse;
  };

  public query ({ caller }) func getConversation() : async [Message] {
    conversation.toArray().sort();
  };

  public shared ({ caller }) func clearConversation() : async () {
    conversation.clear();
  };
};
